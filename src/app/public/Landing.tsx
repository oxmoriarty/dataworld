import {
  Anchor,
  ArrowRight,
  Boxes,
  FileText,
  FlaskConical,
  Fingerprint,
  Network,
  PackageSearch,
  Radar,
  Search,
  ShieldCheck,
  Upload,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from '../router/Link';
import { buttonClasses } from '../ui/Button';
import { GraphPreview } from './landing/GraphPreview';
import { Reveal } from './landing/Reveal';

/**
 * Public landing page (ui-redesign UI-5, design 6). Static copy, no application data, nothing from
 * the protected area. Wording follows the main spec: the data is synthetic and the chain is a test
 * network (R-1.3, R-19.7), and a check proves the record was not changed, not that the event
 * happened (R-8.7, R-10.2). The footer is the shell footer, which links to the privacy notice.
 */
const CONTAINER = 'mx-auto w-full max-w-6xl px-[var(--dw-gutter)]';

const STEPS: readonly { title: string; text: string; Icon: LucideIcon }[] = [
  {
    title: 'Import',
    text: 'Bring in your sites, suppliers and links from CSV files, or open the synthetic sample.',
    Icon: Upload,
  },
  {
    title: 'Explore',
    text: 'See the network as a graph, search it and follow each link.',
    Icon: Search,
  },
  {
    title: 'Simulate',
    text: 'Mark a site as disrupted and see which others it affects and where an alternative route exists.',
    Icon: FlaskConical,
  },
  {
    title: 'Report',
    text: 'Save the result as a report that states its assumptions and limits.',
    Icon: FileText,
  },
  {
    title: 'Anchor',
    text: 'Write the fingerprint of a record to the Base Sepolia test network.',
    Icon: Anchor,
  },
];

const FEATURES: readonly { title: string; text: string; Icon: LucideIcon }[] = [
  {
    title: 'Graph explorer',
    text: 'Pan, search and filter the network. Every status shows an icon and a word, not colour alone.',
    Icon: Network,
  },
  {
    title: 'Scenario Lab',
    text: 'Compare what changes when one or more sites go offline.',
    Icon: Radar,
  },
  {
    title: 'Readable reports',
    text: 'Reports that print cleanly and say what they assume and what they leave out.',
    Icon: FileText,
  },
  {
    title: 'Provenance records',
    text: 'Keep a record of an event and anchor its hash on a test network.',
    Icon: Fingerprint,
  },
  {
    title: 'Verification bundles',
    text: 'Share a bundle so someone else can check a record against the chain.',
    Icon: PackageSearch,
  },
  {
    title: 'Saved to your account',
    text: 'Your worlds are saved to your account, with a copy kept on this device.',
    Icon: Boxes,
  },
];

const TRUST_FLOW: readonly string[] = ['Record', 'Hash', 'Base Sepolia', 'Anyone checks'];

function Actions({ className = '' }: { className?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`.trim()}>
      <Link to="/register" className={buttonClasses('primary', 'md')}>
        Create account
      </Link>
      <Link to="/login" className={buttonClasses('secondary', 'md')}>
        Log in
      </Link>
    </div>
  );
}

function SectionHeading({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="text-h2 font-semibold text-fg">
      {children}
    </h2>
  );
}

export default function LandingView() {
  return (
    <div className="text-fg">
      <section
        aria-labelledby="view-title"
        className="relative isolate overflow-hidden border-b border-border"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 [background-image:var(--dw-brand-glow)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 opacity-60 [background-image:var(--dw-dot-grid)] [background-size:24px_24px] [mask-image:linear-gradient(to_bottom,var(--color-noir),transparent_85%)]"
        />
        <div className={`${CONTAINER} grid items-center gap-10 py-14 lg:grid-cols-2 lg:py-20`}>
          <div className="space-y-6">
            <h1 id="view-title" className="text-display-sm font-semibold text-fg lg:text-display">
              See what a supply-chain failure would reach
            </h1>
            <p className="max-w-prose text-h3 text-fg-muted">
              Import your network, simulate a disruption, and anchor a record of the result so
              anyone can check it was not changed.
            </p>
            <Actions />
            <p className="max-w-prose text-small text-fg-muted">
              Demonstration app. It uses synthetic sample data and the Base Sepolia test network.
            </p>
          </div>
          <GraphPreview />
        </div>
      </section>

      <Reveal>
        <section aria-labelledby="how-title" className={`${CONTAINER} space-y-8 py-16`}>
          <SectionHeading id="how-title">How it works</SectionHeading>
          <div className="relative">
            <div
              aria-hidden="true"
              className="absolute left-0 right-0 top-5 hidden h-px origin-left bg-border-strong/40 transition-transform duration-reveal ease-out group-data-[reveal=hidden]:scale-x-0 lg:block"
            />
            <ol className="relative grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
              {STEPS.map(({ title, text, Icon }, i) => (
                <li key={title} className="space-y-2">
                  <span className="relative inline-flex size-10 items-center justify-center rounded-full border border-border-strong bg-panel text-link">
                    <Icon aria-hidden="true" size={18} />
                  </span>
                  <h3 className="text-body font-semibold text-fg">
                    <span className="text-fg-muted">{String(i + 1)}. </span>
                    {title}
                  </h3>
                  <p className="text-small text-fg-muted">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section
          aria-labelledby="features-title"
          className="border-y border-border bg-bg-subtle py-16"
        >
          <div className={`${CONTAINER} space-y-8`}>
            <SectionHeading id="features-title">Key features</SectionHeading>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ title, text, Icon }) => (
                <li
                  key={title}
                  className="space-y-2 rounded-panel border border-border bg-panel p-5 shadow-panel transition-colors duration-base hover:border-border-strong"
                >
                  <Icon aria-hidden="true" size={20} className="text-link" />
                  <h3 className="text-body font-semibold text-fg">{title}</h3>
                  <p className="text-small text-fg-muted">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section aria-labelledby="trust-title" className={`${CONTAINER} space-y-6 py-16`}>
          <SectionHeading id="trust-title">Provenance and trust</SectionHeading>
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="max-w-prose space-y-4 text-body text-fg-muted">
              <p>
                A provenance record describes one event in your data. Data World turns the record
                into a hash and can write that hash to the Base Sepolia test network. Anyone who
                holds the verification bundle can work out the hash again and compare it with the
                chain.
              </p>
              <p className="text-fg">
                A check shows that the record was not changed since it was anchored, and which
                address anchored it and when. It does not show that the event happened or that the
                record is true.
              </p>
              <p>
                <Link to="/privacy" className="font-medium text-link underline">
                  Read the privacy notice
                </Link>{' '}
                to see what is stored and where.
              </p>
            </div>
            <div
              aria-hidden="true"
              className="flex flex-wrap items-center gap-2 self-start rounded-panel border border-border bg-panel p-5 shadow-panel"
            >
              <ShieldCheck size={20} className="mr-1 text-link" />
              {TRUST_FLOW.map((label, i) => (
                <span key={label} className="inline-flex items-center gap-2">
                  <span className="rounded-control border border-border-strong px-3 py-1.5 text-small font-medium text-fg">
                    {label}
                  </span>
                  {i < TRUST_FLOW.length - 1 ? (
                    <ArrowRight size={16} className="text-fg-muted" />
                  ) : null}
                </span>
              ))}
            </div>
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section aria-labelledby="cta-title" className="border-t border-border bg-bg-subtle py-16">
          <div className={`${CONTAINER} space-y-5`}>
            <SectionHeading id="cta-title">Ready to try it?</SectionHeading>
            <p className="max-w-prose text-body text-fg-muted">
              Open the synthetic sample and follow a disruption through the network.
            </p>
            <Actions />
          </div>
        </section>
      </Reveal>
    </div>
  );
}
