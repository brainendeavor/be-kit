/**
 * Minimal React 19 integration example for `@brainendeavor/be-kit`.
 *
 * React 19 natively passes object/array props and custom event listeners to
 * Custom Elements. Importing `@brainendeavor/be-kit/jsx` enables full TSX
 * autocomplete for all `be-*` tags, props, and `be-*` events.
 */
import '@brainendeavor/be-kit/tokens.css';
import '@brainendeavor/be-kit/components/button';
import '@brainendeavor/be-kit/components/badge';
import '@brainendeavor/be-kit/components/card';
import '@brainendeavor/be-kit/components/data-table';
import '@brainendeavor/be-kit/jsx';

import type { BeTableColumn } from '@brainendeavor/be-kit/components/data-table';
import { confirmDialog } from '@brainendeavor/be-kit/components/dialog';
import { toast } from '@brainendeavor/be-kit/components/toast';
import { THEME_PRESETS, applyTheme } from '@brainendeavor/be-kit/theme';

// Optional: apply any shipped theme preset (e.g. `THEME_PRESETS.spectra` for cut corners)
// applyTheme(THEME_PRESETS.spectra);
void THEME_PRESETS;
void applyTheme;

interface ServiceRow {
  id: string;
  name: string;
  p99Ms: number;
}

const COLUMNS: BeTableColumn<ServiceRow>[] = [
  { id: 'id', header: 'ID', accessorKey: 'id', mono: true, pin: 'left', width: 120 },
  { id: 'name', header: 'Service', accessorKey: 'name', filterable: true },
  { id: 'p99Ms', header: 'P99 (ms)', accessorKey: 'p99Ms', numeric: true, mono: true },
];

const ROWS: ServiceRow[] = [
  { id: 'svc-1', name: 'api-gateway', p99Ms: 12.1 },
  { id: 'svc-2', name: 'ingest-worker', p99Ms: 28.4 },
];

export function React19DashboardExample() {
  const handleDelete = async () => {
    const ok = await confirmDialog({
      heading: 'Drain Service',
      message: 'Drain all active connections from api-gateway?',
      variant: 'danger',
      confirmText: 'DRAIN',
    });
    if (ok) {
      toast.show({ tone: 'success', heading: 'Drained', message: 'Service drained cleanly.' });
    }
  };

  return (
    <be-card elevated>
      <div slot="header" style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
        <strong>Services</strong>
        <be-badge tone="success" dot pulse>
          Healthy
        </be-badge>
      </div>

      <be-data-table
        label="Services"
        selectable
        columns={COLUMNS}
        data={ROWS}
        onbe-row-click={(e: CustomEvent<{ rowId: string }>) => {
          console.log('Selected row:', e.detail.rowId);
        }}
      />

      <div slot="footer">
        <be-button variant="danger" onClick={handleDelete}>
          Drain Service
        </be-button>
      </div>
    </be-card>
  );
}
