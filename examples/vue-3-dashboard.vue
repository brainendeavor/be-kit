<!--
  Minimal Vue 3 integration example for `@brainendeavor/be-kit`.

  In `vite.config.ts`, tell the Vue compiler to treat `be-*` tags as native Custom Elements:
    vue({ template: { compilerOptions: { isCustomElement: (tag) => tag.startsWith('be-') } } })
-->
<script setup lang="ts">
import { ref } from 'vue';
import '@brainendeavor/be-kit/tokens.css';
import '@brainendeavor/be-kit/components/badge';
import '@brainendeavor/be-kit/components/button';
import '@brainendeavor/be-kit/components/card';
import '@brainendeavor/be-kit/components/data-table';
import type { BeRowClickDetail, BeTableColumn } from '@brainendeavor/be-kit/components/data-table';
import { confirmDialog } from '@brainendeavor/be-kit/components/dialog';
import { toast } from '@brainendeavor/be-kit/components/toast';

interface ServiceRow {
  id: string;
  name: string;
  p99Ms: number;
}

const columns: BeTableColumn<ServiceRow>[] = [
  { id: 'id', header: 'ID', accessorKey: 'id', mono: true, pin: 'left', width: 120 },
  { id: 'name', header: 'Service', accessorKey: 'name', filterable: true },
  { id: 'p99Ms', header: 'P99 (ms)', accessorKey: 'p99Ms', numeric: true, mono: true },
];

const rows = ref<ServiceRow[]>([
  { id: 'svc-1', name: 'api-gateway', p99Ms: 12.1 },
  { id: 'svc-2', name: 'ingest-worker', p99Ms: 28.4 },
]);

const selectedRowId = ref<string | null>(null);

function handleRowClick(event: CustomEvent<BeRowClickDetail<ServiceRow>>) {
  selectedRowId.value = event.detail.rowId;
}

async function handleDrain() {
  const ok = await confirmDialog({
    heading: 'Drain Service',
    message: `Drain active connections from ${selectedRowId.value ?? 'selected service'}?`,
    variant: 'danger',
    confirmText: 'DRAIN',
  });
  if (ok) {
    toast.show({ tone: 'success', heading: 'Drained', message: 'Service drained cleanly.' });
  }
}
</script>

<template>
  <be-card elevated>
    <div slot="header" style="display: flex; justify-content: space-between; width: 100%">
      <strong>Services</strong>
      <be-badge tone="success" dot pulse>Healthy</be-badge>
    </div>

    <!-- Bind arrays/objects via `.prop` so Vue sets JS properties directly -->
    <be-data-table
      label="Services"
      selectable
      :columns.prop="columns"
      :data.prop="rows"
      @be-row-click="handleRowClick"
    />

    <div slot="footer">
      <be-button variant="danger" @click="handleDrain">Drain Service</be-button>
    </div>
  </be-card>
</template>
