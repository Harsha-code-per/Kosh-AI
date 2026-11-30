import Link from "next/link";
import styles from "./legal.module.css";

export interface LegalSection {
  readonly id: string;
  readonly heading: string;
  readonly paragraphs: readonly string[];
  readonly bullets?: readonly string[];
}

interface LegalDocumentProps {
  readonly eyebrow: string;
  readonly title: string;
  readonly summary: string;
  readonly siblingHref: string;
  readonly siblingLabel: string;
  readonly sections: readonly LegalSection[];
}

export function LegalDocument({
  eyebrow,
  title,
  summary,
  siblingHref,
  siblingLabel,
  sections,
}: LegalDocumentProps) {
  return (
    <article className={styles.doc}>
      <nav className={styles.crumbs} aria-label="Legal navigation">
        <Link href="/signin">← Back to sign in</Link>
        <Link href="/welcome">Welcome</Link>
        <Link href={siblingHref}>{siblingLabel}</Link>
      </nav>

      <header className="page-heading">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="muted">{summary}</p>
        </div>
      </header>

      <div className={styles.notice} role="note">
        Draft notice — not legal advice; to be reviewed by counsel.
      </div>

      {sections.map(section => (
        <section className="panel" key={section.id} aria-labelledby={section.id}>
          <div className={styles.sectionBody}>
            <h2 id={section.id}>{section.heading}</h2>
            {section.paragraphs.map((text, index) => (
              <p key={index}>{text}</p>
            ))}
            {section.bullets && (
              <ul>
                {section.bullets.map((bullet, index) => (
                  <li key={index}>{bullet}</li>
                ))}
              </ul>
            )}
          </div>
        </section>
      ))}
    </article>
  );
}
