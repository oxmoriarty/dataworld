import { useRef, useState } from 'react';
import { AllProvenancePanel } from './backup/AllProvenancePanel';
import { CloudBackupsPanel } from './backup/CloudBackupsPanel';
import { ExportPanel } from './backup/ExportPanel';
import { RestorePanel, type RestoreHandle } from './backup/RestorePanel';
import { useProtectedStores } from '../../state';

/** `/app/backup`: export a world as a backup file, restore one, and export all provenance records. */
export default function BackupView() {
  const cloud = useProtectedStores().cloud;
  const [savedCount, setSavedCount] = useState(0);
  const restore = useRef<RestoreHandle>(null);
  return (
    <section aria-labelledby="view-title" className="dw-enter space-y-6">
      <h1 id="view-title" className="text-h1 font-semibold tracking-tight text-fg">
        Backup &amp; Data
      </h1>
      <div className="grid gap-6 lg:grid-cols-2">
        <section
          aria-labelledby="export-title"
          className="dw-card-hover rounded-panel border border-border bg-panel p-5 shadow-panel space-y-3"
        >
          <h2 id="export-title" className="text-h3 font-semibold text-fg">
            Export a world
          </h2>
          <ExportPanel
            onSavedToAccount={() => {
              setSavedCount((n) => n + 1);
            }}
          />
        </section>
        {cloud ? (
          <section
            aria-labelledby="cloud-backups-title"
            className="dw-card-hover rounded-panel border border-border bg-panel p-5 shadow-panel space-y-3"
          >
            <h2 id="cloud-backups-title" className="text-h3 font-semibold text-fg">
              Backups in my account
            </h2>
            <CloudBackupsPanel
              refreshKey={savedCount}
              onRestore={(bytes) => {
                restore.current?.inspect(bytes);
              }}
            />
          </section>
        ) : null}
        <section
          aria-labelledby="restore-title"
          className="dw-card-hover rounded-panel border border-border bg-panel p-5 shadow-panel space-y-3"
        >
          <h2 id="restore-title" className="text-h3 font-semibold text-fg">
            Restore from a backup
          </h2>
          <RestorePanel handle={restore} />
        </section>
        <section
          aria-labelledby="all-prov-title"
          className="dw-card-hover rounded-panel border border-border bg-panel p-5 shadow-panel space-y-3"
        >
          <h2 id="all-prov-title" className="text-h3 font-semibold text-fg">
            Your provenance records
          </h2>
          <AllProvenancePanel />
        </section>
      </div>
    </section>
  );
}
