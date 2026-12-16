"""Build the PowerPoint from the numbered slides in docs/DECK.md."""

from io import BytesIO
from pathlib import Path
import re

from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, MSO_AUTO_SIZE
from pptx.util import Inches, Pt


ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
ASSETS = DOCS / "assets"
OUTPUT = ROOT / "Kosh-AI-Submission" / "Kosh-AI-Deck.pptx"

WIDTH, HEIGHT = 40 / 3, 7.5
LEFT, CONTENT = 0.75, WIDTH - 1.5
BACKGROUND = "F6F2E8"
ACCENT = "BC3A22"
INK = "252522"
MUTED = "5F5750"
PANEL = "FBF8F0"
TINT = "EFE7D9"
RULE = "D6CABB"
WHITE = "FFFFFF"
LINK = re.compile(r"\[([^\]]+)\]\(([^)]+)\)")


def color(hex_value):
    return RGBColor.from_string(hex_value)


def read_deck():
    markdown = (DOCS / "DECK.md").read_text(encoding="utf-8")
    sections = re.split(r"^## \d+\. (.+)$", markdown, flags=re.MULTILINE)
    for title, section in zip(sections[1::2], sections[2::2]):
        *blocks, source = re.split(r"\n\s*\n", section.strip())
        if not source.startswith("*Source · "):
            raise ValueError(f"Missing source line for {title}")
        yield title, blocks, source.strip("*")


def set_text(frame, value, size, *, bold=False, ink=INK):
    frame.clear()
    frame.word_wrap = True
    frame.auto_size = MSO_AUTO_SIZE.NONE
    frame.vertical_anchor = MSO_ANCHOR.TOP
    for index, line in enumerate(value.splitlines()):
        paragraph = frame.paragraphs[0] if index == 0 else frame.add_paragraph()
        paragraph.line_spacing = Pt(size * 1.22)
        paragraph.space_before = paragraph.space_after = Pt(0)
        run = paragraph.add_run()
        run.text = line
        run.font.name = "Segoe UI"
        run.font.size = Pt(size)
        run.font.bold = bold
        run.font.color.rgb = color(ink)


def textbox(slide, value, x, y, w, h, size, **style):
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    frame = box.text_frame
    frame.margin_left = frame.margin_right = Pt(0)
    frame.margin_top = frame.margin_bottom = Pt(0)
    set_text(frame, value, size, **style)
    return box


def rectangle(slide, x, y, w, h, fill):
    shape = slide.shapes.add_shape(
        MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h)
    )
    shape.fill.solid()
    shape.fill.fore_color.rgb = color(fill)
    shape.line.fill.background()
    return shape


def add_heading(slide, title):
    rectangle(slide, LEFT, 0.52, 0.6, 0.06, ACCENT)
    textbox(slide, title, LEFT, 0.76, CONTENT, 0.73, 34, bold=True)


def add_source(slide, source):
    visible = re.sub(r" [^.]+\bTODO\.$", "", source)
    visible = LINK.sub(r"\1", visible)
    rectangle(slide, LEFT, 6.97, CONTENT, 0.012, RULE)
    textbox(slide, visible, LEFT, 7.09, CONTENT, 0.28, 10, ink=MUTED)


def add_notes(slide, blocks, source):
    references = LINK.sub(r"\1 (\2)", source)
    slide.notes_slide.notes_text_frame.text = "\n\n".join([*blocks, references])


def add_table(slide, markdown, y, widths, heights, size):
    rows = [line.strip("|").split("|") for line in markdown.splitlines()]
    del rows[1]  # Markdown's header separator.
    shape = slide.shapes.add_table(
        len(rows), len(widths), Inches(LEFT), Inches(y),
        Inches(sum(widths)), Inches(sum(heights)),
    )
    table = shape.table
    table.first_row = table.horz_banding = False
    for column, width in zip(table.columns, widths):
        column.width = Inches(width)
    for row_index, (row, height) in enumerate(zip(rows, heights)):
        table.rows[row_index].height = Inches(height)
        header = row_index == 0
        for column_index, value in enumerate(row):
            cell = table.cell(row_index, column_index)
            cell.margin_left = cell.margin_right = Inches(0.21)
            cell.margin_top = cell.margin_bottom = Inches(0.13)
            cell.fill.solid()
            cell.fill.fore_color.rgb = color(ACCENT if header else (PANEL if row_index % 2 else TINT))
            set_text(cell.text_frame, value.strip(), size, bold=header or column_index == 0,
                     ink=WHITE if header else INK)
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE


def add_capture(slide, path, crop, x, y, w, h):
    # Embed just the relevant region and preserve its native aspect ratio.
    with Image.open(path) as image:
        capture = image.crop(crop)
        buffer = BytesIO()
        capture.save(buffer, format="PNG")
    buffer.seek(0)
    scale = min(w / capture.width, h / capture.height)
    width, height = capture.width * scale, capture.height * scale
    slide.shapes.add_picture(
        buffer, Inches(x + (w - width) / 2), Inches(y + (h - height) / 2),
        Inches(width), Inches(height),
    )


def add_title(slide, title, blocks):
    subtitle, introduction = blocks
    rectangle(slide, LEFT, 1.18, 0.82, 0.075, ACCENT)
    textbox(slide, subtitle.strip("*"), LEFT, 1.56, CONTENT, 0.49, 20, bold=True, ink=ACCENT)
    textbox(slide, title.replace(", two", ",\ntwo"), LEFT, 2.25, CONTENT, 2.05, 54, bold=True)
    textbox(slide, introduction, LEFT, 4.72, 9.55, 1.73, 23)


def add_ca_view(slide, blocks):
    overview, label, value = blocks
    textbox(slide, overview, LEFT, 1.77, 5.32, 2.37, 20)
    textbox(slide, label.strip("*"), LEFT, 4.38, 5.32, 0.40, 20, bold=True, ink=ACCENT)
    textbox(slide, value, LEFT, 4.89, 5.32, 1.99, 20)
    add_capture(slide, ASSETS / "workbench-clients.jpg", (264, 40, 1440, 900),
                6.46, 1.77, 6.12, 4.6)


def add_owner_view(slide, blocks):
    overview, value = blocks
    textbox(slide, overview, LEFT, 1.83, 5.65, 2.48, 23)
    rectangle(slide, LEFT, 4.48, 5.65, 1.52, TINT)
    rectangle(slide, LEFT, 4.48, 0.06, 1.52, ACCENT)
    textbox(slide, value.strip("*"), LEFT + 0.26, 4.66, 5.12, 1.23, 23, bold=True)
    hindi_home = ROOT / "apps" / "ca-workbench-web" / "public" / "deck" / "owner-mobile-hi.png"
    add_capture(slide, hindi_home, (0, 645, 965, 1384), 6.77, 1.71, 5.81, 4.91)


def add_roles(slide, blocks):
    table, *demo = blocks
    add_table(slide, table, 1.59, (CONTENT / 2,) * 2, (0.63, 0.96, 0.65, 0.96), 18)
    add_capture(slide, ASSETS / "storyline-3-human-gate.jpg", (380, 350, 1186, 509),
                LEFT, 4.97, CONTENT, 1.74)
    return demo


def add_competitors(slide, blocks):
    add_table(slide, blocks[0], 1.64, (2.50, 3.74, CONTENT - 6.24),
              (0.70, 1.39, 1.44, 1.20), 19)


def add_workflow(slide, blocks):
    for index, line in enumerate(blocks[0].splitlines()):
        number, item = line.split(" ", 1)
        x = LEFT + (index % 2) * 6.07
        y = 1.67 + (index // 2) * 2.62
        rectangle(slide, x, y, 5.76, 2.36, PANEL)
        rectangle(slide, x, y, 5.76, 0.035, RULE)
        textbox(slide, number, x + 0.28, y + 0.20, 0.65, 0.57, 29, bold=True, ink=ACCENT)
        textbox(slide, item, x + 0.28, y + 0.80, 5.16, 1.50, 21)


def add_pricing(slide, blocks):
    table, prices, model = blocks
    add_table(slide, table, 1.59, (2.40, 3.98, CONTENT - 6.38),
              (0.65, 0.61, 0.61, 0.61, 0.92), 18)
    textbox(slide, prices, LEFT, 5.17, CONTENT, 0.73, 18)
    textbox(slide, model, LEFT, 5.99, CONTENT, 0.73, 18)


def add_market(slide, blocks):
    headline, market, *todo = blocks
    count, label = headline.strip("*").split(" practising", 1)
    textbox(slide, count, LEFT, 1.92, CONTENT, 1.34, 70, bold=True, ink=ACCENT)
    textbox(slide, "practising" + label, LEFT, 3.37, CONTENT, 0.80, 40, bold=True)
    rectangle(slide, LEFT, 4.48, 0.80, 0.06, ACCENT)
    textbox(slide, market, LEFT, 4.91, 9.68, 1.52, 24)
    return todo


def add_evidence(slide, blocks):
    bullets, label, next_evidence = blocks
    for index, line in enumerate(bullets.splitlines()):
        y = 1.93 + index * 1.37
        rectangle(slide, LEFT, y + 0.13, 0.085, 0.085, ACCENT)
        textbox(slide, line.removeprefix("- "), LEFT + 0.27, y, 6.17, 1.18, 21)
    rectangle(slide, 7.60, 1.92, 4.98, 3.90, TINT)
    rectangle(slide, 7.60, 1.92, 4.98, 0.06, ACCENT)
    textbox(slide, label.strip("*"), 7.9, 2.25, 4.35, 0.57, 25, bold=True, ink=ACCENT)
    textbox(slide, next_evidence, 7.9, 3.04, 4.34, 2.49, 23)


def main():
    layouts = (
        add_title, add_ca_view, add_owner_view, add_roles, add_competitors,
        add_workflow, add_pricing, add_market, add_evidence,
    )
    deck = list(read_deck())
    if len(deck) != len(layouts):
        raise ValueError(f"Expected {len(layouts)} numbered slides, found {len(deck)}")

    presentation = Presentation()
    presentation.slide_width, presentation.slide_height = Inches(WIDTH), Inches(HEIGHT)
    presentation.core_properties.title = "Kosh AI · Tech4Bharat pitch deck"
    for index, ((title, blocks, source), layout) in enumerate(zip(deck, layouts)):
        slide = presentation.slides.add_slide(presentation.slide_layouts[6])
        slide.background.fill.solid()
        slide.background.fill.fore_color.rgb = color(BACKGROUND)
        if index == 0:
            layout(slide, title, blocks)
            notes = []
        else:
            add_heading(slide, title)
            notes = layout(slide, blocks) or []
        add_source(slide, source)
        add_notes(slide, [block.strip("*") for block in notes], source)

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    presentation.save(OUTPUT)
    print(f"Wrote {len(deck)} slides to {OUTPUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
