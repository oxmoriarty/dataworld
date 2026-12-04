/**
 * Public privacy notice (R-19.5, design 12.7, P14.2). Static text from `privacyNotice.ts`. It
 * shows no application data and imports nothing from protected code, state or services.
 */
import { NOTICE_INTRO, NOTICE_SECTIONS } from './privacyNotice';

export default function PrivacyView() {
  return (
    <article aria-labelledby="view-title" className="dw-enter mx-auto max-w-3xl space-y-6">
      <header className="space-y-2">
        <h1 id="view-title" className="text-h1 font-semibold tracking-tight text-fg">
          Privacy notice
        </h1>
        <p className="text-body text-fg-muted">{NOTICE_INTRO}</p>
      </header>

      <div className="rounded-panel border border-border bg-bg-subtle/60 p-5 shadow-panel">
        <nav aria-label="Sections of this notice">
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {NOTICE_SECTIONS.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="inline-block rounded-control px-2 py-1 text-small font-medium text-link transition-colors duration-fast hover:bg-accent-soft hover:underline"
                >
                  {section.heading}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="space-y-4">
        {NOTICE_SECTIONS.map((section) => (
          <section
            key={section.id}
            aria-labelledby={section.id}
            className="rounded-panel border border-border bg-panel p-5 shadow-panel space-y-2.5"
          >
            <h2 id={section.id} className="text-h3 font-semibold text-fg">
              {section.heading}
            </h2>
            {section.statements.map((statement) => (
              <p key={statement.id} className="text-body text-fg-muted">
                {statement.text}
              </p>
            ))}
          </section>
        ))}
      </div>
    </article>
  );
}
