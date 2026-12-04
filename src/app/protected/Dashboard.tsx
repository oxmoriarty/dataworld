import { useMemo, type ReactNode } from 'react';
import { countTypes, type TypeCount } from '../../adapters/flow/filters';
import { buildGraph } from '../../core/graph';
import type { World } from '../../core/model/types';
import { Link } from '../router/Link';
import { buttonClasses } from '../ui/Button';
import { Card } from '../ui/Card';
import { LocationBadge, SyntheticLabel } from '../worlds/LocationBadge';
import { useSelectedWorld } from '../worlds/useSelectedWorld';
import { WorldLoadError } from '../worlds/WorldLoadError';
import { useProtectedStores, useStoreSelector } from '../../state';
import { NETWORK_LABEL, walletStatusText } from '../wallet/walletText';
import { ProvenanceSummaryPanel } from './provenance/ProvenanceSummaryPanel';

const SHORT_HASH_CHARS = 10;

/** Shortened hash for display, e.g. 0x1234abcd…cdef. The full value is never needed here. */
function shortHash(hash: string): string {
  return hash.length <= SHORT_HASH_CHARS + 6
    ? hash
    : `${hash.slice(0, SHORT_HASH_CHARS)}...${hash.slice(-4)}`;
}

function TypeList({ title, items }: { title: string; items: readonly TypeCount[] }) {
  return (
    <div className="space-y-1.5">
      <h4 className="text-small font-medium text-fg">{title}</h4>
      {items.length === 0 ? (
        <p className="text-small text-fg-muted">None</p>
      ) : (
        <ul className="space-y-1 text-small text-fg-muted tabular-nums">
          {items.map((t) => (
            <li key={t.type}>
              {t.label}: {t.count}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function DashPanel({
  id,
  title,
  className = '',
  children,
}: {
  id: string;
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className={`dw-card-hover rounded-panel border border-border bg-panel p-5 shadow-panel space-y-3 ${className}`.trim()}
    >
      <h3 id={id} className="text-body font-semibold text-fg">
        {title}
      </h3>
      {children}
    </section>
  );
}

function WorldSummary({
  world,
  location,
}: {
  world: World;
  location: Parameters<typeof LocationBadge>[0]['location'];
}) {
  const graph = useMemo(() => buildGraph(world), [world]);
  const types = useMemo(() => countTypes(world), [world]);
  const stores = useProtectedStores();
  const wallet = useStoreSelector(stores.wallet, (s) => s);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <DashPanel id="dash-counts" title="Counts" className="md:col-span-2">
        {graph.ok ? (
          <p data-testid="dash-counts" className="text-body font-medium text-fg tabular-nums">
            {graph.value.index.entityKeys.length} entities,{' '}
            {graph.value.index.relationshipKeys.length} relationships
          </p>
        ) : (
          <p role="alert" className="text-small text-danger">
            The world has data problems, so counts are not available.
          </p>
        )}
        <div className="grid gap-4 border-t border-border pt-3 sm:grid-cols-2" data-testid="dash-types">
          <TypeList title="Entity types" items={types.entityTypes} />
          <TypeList title="Relationship types" items={types.relationshipTypes} />
        </div>
      </DashPanel>
      <DashPanel id="dash-scenario" title="Scenario">
        <p className="text-small text-fg-muted">Scenario status: none. No scenario is active.</p>
      </DashPanel>
      <DashPanel id="dash-sync" title="Location and sync">
        <div className="space-y-1.5 text-small text-fg-muted">
          <p>
            <LocationBadge location={location} />
          </p>
          <p>Sync status: not available yet.</p>
          <p>Import date: {new Date(world.createdAt).toLocaleDateString('en-GB')}</p>
          <p>
            Dataset hash:{' '}
            {world.datasetHash ? (
              <code title={world.datasetHash} className="text-fg">
                {shortHash(world.datasetHash)}
              </code>
            ) : (
              'not available'
            )}
          </p>
        </div>
      </DashPanel>
      <DashPanel id="dash-prov" title="Provenance">
        <ProvenanceSummaryPanel
          repository={stores.repositories.provenance}
          worldId={world.id}
          walletConnected={wallet.status === 'connected' || wallet.status === 'wrong_network'}
        />
      </DashPanel>
      <DashPanel id="dash-wallet" title="Wallet and network">
        <div className="space-y-1.5 text-small text-fg-muted">
          <p data-testid="dash-wallet" className="font-medium text-fg">
            {walletStatusText(wallet)}
          </p>
          <p>
            {wallet.status === 'connected'
              ? `Network: ${NETWORK_LABEL}.`
              : wallet.status === 'wrong_network'
                ? 'Base Sepolia (chain id 84532) is required to submit. Switch the network in the wallet panel.'
                : 'Records can be created now. Submitting to Base Sepolia needs a connected wallet.'}
          </p>
        </div>
      </DashPanel>
    </div>
  );
}

function NoWorld() {
  return (
    <Card className="space-y-4" data-testid="no-world">
      <p className="text-body text-fg-muted">
        No world selected. Load the sample or import CSV files to create one.
      </p>
      <p className="flex flex-wrap gap-3">
        <Link to="/app/import" className={buttonClasses('primary', 'md')}>
          Load sample
        </Link>
        <Link to="/app/import" className={buttonClasses('secondary', 'md')}>
          Import CSV
        </Link>
      </p>
    </Card>
  );
}

export default function DashboardView() {
  const selected = useSelectedWorld();
  return (
    <section aria-labelledby="view-title" className="dw-enter space-y-6">
      <header className="space-y-1">
        <h1 id="view-title" className="text-h1 font-semibold tracking-tight text-fg">
          Dashboard
        </h1>
        <p className="max-w-prose text-body text-fg-muted">Overview of the selected world.</p>
      </header>
      {selected.status === 'empty' ? (
        <NoWorld />
      ) : (
        <div className="space-y-4" data-testid="selected-world">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-h2 font-semibold text-fg">{selected.item.summary.name}</h2>
            <LocationBadge location={selected.item.location} />
            {selected.item.summary.isSynthetic && <SyntheticLabel />}
          </div>
          {selected.status === 'ready' ? (
            <WorldSummary world={selected.world} location={selected.item.location} />
          ) : selected.status === 'error' ? (
            <WorldLoadError notOnDevice={selected.notOnDevice} />
          ) : (
            <p role="status" className="text-small text-fg-muted">
              Loading world
            </p>
          )}
        </div>
      )}
    </section>
  );
}
