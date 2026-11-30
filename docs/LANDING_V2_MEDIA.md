# Landing v2: media plan (what exists, what is missing, and who makes each piece)

Design DNA is unchanged and already approved (see `DESIGN_DIRECTION.md`): domain metaphor "a shoebox of bills becomes one ruled ledger line, and a human stamps it", calm / ledger-precise / quietly warm, palette `--ground #F4EEE1`, `--surface #FBF8F0`, `--tint #EAE2D0`, `--ink #1D2421`, one accent `--accent #BC3A22` (rubber-stamp vermilion), `--success #2F6B4F`, haldi `#E8A317` as a fill only. Display face Fraunces, text face Instrument Sans.

## What exists
| Piece | State |
|---|---|
| Landing hero film (220 frames, scroll-scrubbed) | Built; source clips were 640x360 upscaled, so large screens look soft |
| Closing loop clip | `public/media/landing-loop.mp4` (one clip) |
| Sign-in backdrop | `public/media/signin-1.mp4`, `signin-2.mp4` |
| Sign-up backdrop | Missing |
| Brand mark and logo | Missing (`public/brand/` does not exist; the "K" tile is CSS) |
| Icon family | Missing |
| Ask Kosh avatar | Missing |

## Who generates what
| Asset | Maker | Notes |
|---|---|---|
| Logo mark, icon family (9), Ask Kosh avatar | Codex image generation, then I convert to webp | Section A. No text inside any image; the wordmark is typeset in Fraunces |
| Hero film in 3 acts, closing loop, sign-up backdrop (clips) | You, in Veo / Flow, from the prompts below | Neither Codex nor the Gemini agent has a video tool. Drop the files into `public/media/` and I extract frames and wire them in |

## B. Video prompts (paste into Veo / Flow; every clip: 16:9, 1920x1080 or higher, 24 fps, 8 s, no audio, slow steady camera, no text, letters, numbers, logos or faces)
Style line to prepend to every prompt:
"Bright premium daylight, soft warm window light, shallow depth of field, calm and precise. Palette: ledger-cream #F4EEE1, cotton-paper #FBF8F0, kraft #EAE2D0, green-black ink #1D2421, one accent of rubber-stamp vermilion #BC3A22, small touches of turmeric #E8A317. No text, no letters, no numbers, no logos, no faces."

1. `landing-1.mp4` (act 1, the problem): "Top-down slow push-in over a worn wooden shop counter. A cardboard shoebox overflows with crumpled paper bills and receipts, a brass weighing scale and an ink pad stand at the edge. Paper edges flutter slightly in a breeze. Nothing is organised."
2. `landing-2.mp4` (act 2, the transformation): "Same counter, same top-down angle. The loose bills lift softly out of the shoebox one by one, thin vermilion threads of light connect them in the air, and they glide down and align into neat rows on an open cloth-bound ledger with ruled lines. Calm, precise motion, nothing fast."
3. `landing-3.mp4` (act 3, resolved, seamless loop, first frame equals last frame): "The open ledger now shows tidy ruled rows. A single wooden rubber stamp with a vermilion pad presses down once on the last row, lifts, and leaves a clean vermilion mark. Then the camera drifts back gently to the starting framing so the clip loops seamlessly."
4. `signup-1.mp4` and `signup-2.mp4` (welcoming, joining the team; centre or one half kept brighter and quieter so a form stays readable; second clip loops with the first): "A bright shop interior, shelves of jars and cloth bolts softly out of focus, warm sun through a doorway, a hand sets a small brass bell on the counter. Calm, welcoming, slow camera drift to the right." / "The same shop, a ledger and a pen on the counter in the quiet foreground, light moving slowly across the cream page."

After you drop `landing-1..3.mp4` into `apps/ca-workbench-web/public/media/`, the hero frames are rebuilt with
`ffmpeg -i landing-N.mp4 -vf "fps=10,scale=1600:-1" -c:v libwebp -quality 72 f_%03d.webp` (clips concatenated first; about 220 frames, under 12 MB in total), keeping the current frame loader and the nearest-loaded-frame fallback.
