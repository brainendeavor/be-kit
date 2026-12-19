import './fonts.js';
import './styles.css';
import '@brainendeavor/be-kit/observability';
import type {
  BeCodeBlock,
  BeCommandPalette,
  BeLogEntry,
  BeLogViewer,
  BeSparkline,
  BeSplitPane,
  BeWaterfall,
} from '@brainendeavor/be-kit/observability';
import {
  DEFAULT_FONT_PRESET_ID,
  DEFAULT_THEME_SPEC,
  FONT_PRESETS,
  RAMP_STEPS,
  THEME_PRESETS,
  THEME_PRESET_IDS,
  announce,
  applyTheme,
  confirmDialog,
  formatOklch,
  getThemeFontAttributions,
  getThemePromptTemplate,
  notifications,
  setThemeDensity,
  setThemeMode,
  toast,
  validateThemeSpec,
  type BeAccordion,
  type BeCombobox,
  type BeComboboxChangeDetail,
  type BeDataTable,
  type BeDensityMode,
  type BeDialog,
  type BeDrawer,
  type BeFileUpload,
  type BeFilesChangeDetail,
  type BeFontPresetId,
  type BeRadioGroup,
  type BeRadiusPreset,
  type BeRowReorderDetail,
  type BeSegmentedControl,
  type BeSlider,
  type BeSortAppliedDetail,
  type BeSortStaleChangeDetail,
  type BeStepper,
  type BeTableColumn,
  type BeThemeMode,
  type BeThemePresetId,
  type BeThemeSpec,
} from '@brainendeavor/be-kit';
import { html } from 'lit';

let currentSpec: BeThemeSpec = { ...DEFAULT_THEME_SPEC };
let activePresetId: BeThemePresetId | 'custom' = 'cobalt';

const themeSelect = document.querySelector<HTMLSelectElement>('#theme-select')!;
const customThemeOption = themeSelect.querySelector<HTMLOptionElement>('option[value="custom"]')!;
const fontSelect = document.querySelector<HTMLSelectElement>('#font-select')!;
const studioFontSelect = document.querySelector<HTMLSelectElement>('#studio-font-select')!;
const fontAttributionsEl = document.querySelector<HTMLElement>('#font-attributions')!;
const modeSelect = document.querySelector<HTMLSelectElement>('#mode-select')!;
const densitySelect = document.querySelector<HTMLSelectElement>('#density-select')!;
const showcaseThemeGrid = document.querySelector<HTMLElement>('#showcase-theme-grid')!;
const viewTabs = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-view]'));
const viewShowcase = document.querySelector<HTMLElement>('#view-showcase')!;
const viewStudio = document.querySelector<HTMLElement>('#view-studio')!;

function setActiveView(view: 'showcase' | 'studio', updateHash = true): void {
  const isStudio = view === 'studio';
  viewShowcase.hidden = isStudio;
  viewStudio.hidden = !isStudio;
  for (const tab of viewTabs) {
    tab.setAttribute('aria-selected', String(tab.dataset.view === view));
  }
  if (updateHash) {
    const targetHash = isStudio ? '#studio' : '#showcase';
    if (window.location.hash !== targetHash) {
      history.replaceState(null, '', targetHash);
    }
  }
}

for (const tab of viewTabs) {
  tab.addEventListener('click', () => {
    const view = tab.dataset.view === 'studio' ? 'studio' : 'showcase';
    setActiveView(view);
    announce(`Switched to ${view === 'studio' ? 'Theme Studio' : 'Component Showcase'}`);
  });
}

document.querySelector('#open-studio-btn')?.addEventListener('click', () => {
  setActiveView('studio');
});
document.querySelector('#back-to-showcase-btn')?.addEventListener('click', () => {
  setActiveView('showcase');
});

window.addEventListener('hashchange', () => {
  setActiveView(window.location.hash === '#studio' ? 'studio' : 'showcase', false);
});

showcaseThemeGrid.innerHTML = THEME_PRESET_IDS.map((id) => {
  const spec = THEME_PRESETS[id];
  const r = spec.radius ?? 'md';
  const radiusLabel = r.startsWith('cut') ? `corners: ${r}` : `radius: ${r}`;
  return `<button type="button" class="pg-theme-card" data-preset="${id}" aria-pressed="${id === activePresetId}">
    <span class="pg-theme-dot" style="background:${spec.accent}" aria-hidden="true"></span>
    <span class="pg-theme-card-meta">
      <span class="pg-theme-card-name">${spec.name}</span>
      <span class="pg-theme-card-sub be-mono">${radiusLabel}</span>
    </span>
  </button>`;
}).join('');
const themeNameInput = document.querySelector<HTMLInputElement>('#theme-name')!;
const accentPicker = document.querySelector<HTMLInputElement>('#accent-picker')!;
const accentHex = document.querySelector<HTMLInputElement>('#accent-hex')!;
const neutralHue = document.querySelector<HTMLInputElement>('#neutral-hue')!;
const neutralHueVal = document.querySelector<HTMLElement>('#neutral-hue-val')!;
const neutralChroma = document.querySelector<HTMLInputElement>('#neutral-chroma')!;
const neutralChromaVal = document.querySelector<HTMLElement>('#neutral-chroma-val')!;
const radiusSelect = document.querySelector<HTMLSelectElement>('#radius-select')!;
const accentRampEl = document.querySelector<HTMLElement>('#accent-ramp')!;
const chartPaletteEl = document.querySelector<HTMLElement>('#chart-palette')!;
const auditTbody = document.querySelector<HTMLElement>('#audit-tbody')!;
const auditSummary = document.querySelector<HTMLElement>('#audit-summary')!;
const themeJsonEl = document.querySelector<HTMLTextAreaElement>('#theme-json')!;
const jsonErrorEl = document.querySelector<HTMLElement>('#json-error')!;
const compiledCssEl = document.querySelector<HTMLElement>('#compiled-css')!;

function renderTheme(spec: BeThemeSpec, presetId: BeThemePresetId | 'custom' = 'custom'): void {
  currentSpec = spec;
  activePresetId = presetId;
  const compiled = applyTheme(spec);

  if (presetId === 'custom') {
    customThemeOption.hidden = false;
    customThemeOption.textContent = `Custom: ${spec.name}`;
    themeSelect.value = 'custom';
  } else {
    customThemeOption.hidden = true;
    themeSelect.value = presetId;
  }

  document.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.preset === presetId));
  });

  themeNameInput.value = spec.name;
  accentPicker.value = spec.accent;
  accentHex.value = spec.accent;
  neutralHue.value = String(spec.neutral?.hue ?? 255);
  neutralHueVal.textContent = neutralHue.value;
  neutralChroma.value = String(spec.neutral?.chroma ?? 0.012);
  neutralChromaVal.textContent = neutralChroma.value;
  radiusSelect.value = spec.radius ?? 'md';
  const activeFontPreset = spec.fontPreset ?? DEFAULT_FONT_PRESET_ID;
  fontSelect.value = activeFontPreset;
  studioFontSelect.value = activeFontPreset;

  const attributions = getThemeFontAttributions(spec);
  if (attributions.length === 0) {
    fontAttributionsEl.textContent = 'Typography: OS native system fonts (zero webfonts loaded).';
  } else {
    fontAttributionsEl.innerHTML =
      '<strong>Typography &amp; Licenses:</strong> ' +
      attributions
        .map(
          (f) =>
            `<a href="${f.homepage}" target="_blank" rel="noopener">${f.name}</a> (${f.author}, <a href="${f.licenseUrl}" target="_blank" rel="noopener">${f.license}</a>)`,
        )
        .join(' · ');
  }

  themeJsonEl.value = JSON.stringify(spec, null, 2);
  compiledCssEl.textContent = compiled.css;

  // Render accent ramp
  accentRampEl.innerHTML = RAMP_STEPS.map((step) => {
    const cssColor = formatOklch(compiled.ramps.accent[step]);
    return `<div class="pg-swatch"><div class="pg-swatch-box" style="background:${cssColor}"></div><span class="be-tabular">${step}</span></div>`;
  }).join('');

  // Render chart palette
  chartPaletteEl.innerHTML = [1, 2, 3, 4, 5, 6]
    .map(
      (idx) =>
        `<div class="pg-swatch"><div class="pg-swatch-box" style="background:var(--be-chart-${idx})"></div><span class="be-mono">chart-${idx}</span></div>`,
    )
    .join('');

  // Render contrast audit
  const failCount = compiled.audit.filter((a) => !a.passed).length;
  auditSummary.textContent =
    failCount === 0
      ? `All ${compiled.audit.length} pairs passing`
      : `${failCount} of ${compiled.audit.length} pairs failing`;
  auditSummary.dataset.tone = failCount === 0 ? 'success' : 'danger';

  auditTbody.innerHTML = compiled.audit
    .map(
      (row) => `<tr>
        <td>${row.mode}</td>
        <td class="be-mono">${row.pair}</td>
        <td>${row.kind} (≥ ${row.required}:1)</td>
        <td class="be-tabular be-mono">${row.ratio.toFixed(2)}:1</td>
        <td><span class="pg-pill" data-tone="${row.passed ? 'success' : 'danger'}">${row.passed ? 'PASS' : 'FAIL'}</span></td>
      </tr>`,
    )
    .join('');
}

themeSelect.addEventListener('change', () => {
  const key = themeSelect.value as BeThemePresetId | 'custom';
  if (key !== 'custom' && key in THEME_PRESETS) {
    const preset = THEME_PRESETS[key];
    jsonErrorEl.hidden = true;
    renderTheme(preset, key);
    announce(`Applied theme ${preset.name}`);
  }
});

modeSelect.addEventListener('change', () => {
  const mode = modeSelect.value as BeThemeMode;
  setThemeMode(mode);
  announce(`Color mode switched to ${mode}`);
});

densitySelect.addEventListener('change', () => {
  const density = densitySelect.value as BeDensityMode;
  setThemeDensity(density);
  currentSpec = { ...currentSpec, density };
  announce(`Density switched to ${density}`);
});

themeNameInput.addEventListener('input', () => {
  renderTheme({ ...currentSpec, name: themeNameInput.value || 'Custom Theme' });
});

accentPicker.addEventListener('input', () => {
  renderTheme({ ...currentSpec, accent: accentPicker.value });
});

accentHex.addEventListener('change', () => {
  const res = validateThemeSpec({ ...currentSpec, accent: accentHex.value });
  if (res.valid) {
    jsonErrorEl.hidden = true;
    renderTheme(res.spec);
  } else {
    jsonErrorEl.hidden = false;
    jsonErrorEl.textContent = res.errors.join(' ');
  }
});

neutralHue.addEventListener('input', () => {
  renderTheme({
    ...currentSpec,
    neutral: { ...currentSpec.neutral, hue: Number(neutralHue.value) },
  });
});

neutralChroma.addEventListener('input', () => {
  renderTheme({
    ...currentSpec,
    neutral: { ...currentSpec.neutral, chroma: Number(neutralChroma.value) },
  });
});

radiusSelect.addEventListener('change', () => {
  renderTheme({ ...currentSpec, radius: radiusSelect.value as BeRadiusPreset });
});

function applyFontPresetOverride(fontPreset: BeFontPresetId): void {
  const { fonts: _ignored, ...rest } = currentSpec;
  renderTheme({ ...rest, fontPreset }, activePresetId);
  announce(`Font pairing switched to ${FONT_PRESETS[fontPreset].label}`);
}

fontSelect.addEventListener('change', () => {
  applyFontPresetOverride(fontSelect.value as BeFontPresetId);
});

studioFontSelect.addEventListener('change', () => {
  applyFontPresetOverride(studioFontSelect.value as BeFontPresetId);
});

document.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = (btn.dataset.preset ?? 'cobalt') as BeThemePresetId;
    const preset = THEME_PRESETS[key];
    if (preset) {
      jsonErrorEl.hidden = true;
      renderTheme(preset, key);
      announce(`Applied preset theme ${preset.name}`);
    }
  });
});

document.querySelector<HTMLButtonElement>('#apply-json-btn')!.addEventListener('click', () => {
  try {
    const parsed: unknown = JSON.parse(themeJsonEl.value);
    const res = validateThemeSpec(parsed);
    if (!res.valid) {
      jsonErrorEl.hidden = false;
      jsonErrorEl.textContent = res.errors.join(' ');
      return;
    }
    jsonErrorEl.hidden = true;
    renderTheme(res.spec);
    announce(`Applied JSON theme ${res.spec.name}`);
  } catch (err) {
    jsonErrorEl.hidden = false;
    jsonErrorEl.textContent = err instanceof Error ? err.message : 'Invalid JSON';
  }
});

document.querySelector<HTMLButtonElement>('#copy-css-btn')!.addEventListener('click', async () => {
  await navigator.clipboard?.writeText(compiledCssEl.textContent ?? '');
  announce('Copied compiled CSS to clipboard');
});

document.querySelector<HTMLButtonElement>('#copy-json-btn')!.addEventListener('click', async () => {
  await navigator.clipboard?.writeText(JSON.stringify(currentSpec, null, 2));
  announce('Copied theme JSON to clipboard');
});

document.querySelector<HTMLButtonElement>('#copy-prompt-btn')!.addEventListener('click', async () => {
  await navigator.clipboard?.writeText(getThemePromptTemplate());
  announce('Copied LLM theme prompt to clipboard');
});

document.querySelector<HTMLButtonElement>('#copy-ai-context-btn')!.addEventListener('click', async () => {
  const snippet = [
    'Use @brainendeavor/be-kit Web Components (be-*).',
    'Read node_modules/@brainendeavor/be-kit/dist/llms.txt (or https://be-kit.brainendeavor.com/llms.txt) and llms-full.txt before writing code.',
    'Always import @brainendeavor/be-kit/tokens.css once, pass arrays/objects as JS properties, listen to be-* custom events, and style via --be-* tokens or ::part().',
    '',
    'Current BeThemeSpec:',
    '```json',
    JSON.stringify(currentSpec, null, 2),
    '```',
  ].join('\n');
  await navigator.clipboard?.writeText(snippet);
  announce('Copied AI coding agent context to clipboard');
});

const demoShell = document.querySelector('#demo-shell');
const shellStatus = document.querySelector('#shell-status');
demoShell?.addEventListener('be-nav-select', (event) => {
  const detail = (event as CustomEvent<{ value: string }>).detail;
  demoShell.querySelectorAll('be-nav-item').forEach((item) => {
    item.toggleAttribute('active', item.getAttribute('value') === detail.value);
  });
  if (shellStatus) {
    shellStatus.innerHTML = `Selected view: <strong>${detail.value}</strong>`;
  }
});

const demoForm = document.querySelector<HTMLFormElement>('#demo-form');
const formOutput = document.querySelector<HTMLElement>('#form-output');
demoForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const fd = new FormData(demoForm);
  const obj: Record<string, string | string[]> = {};
  for (const [k, v] of fd.entries()) {
    const val = String(v);
    if (k in obj) {
      const existing = obj[k]!;
      obj[k] = Array.isArray(existing) ? [...existing, val] : [existing, val];
    } else {
      obj[k] = val;
    }
  }
  if (formOutput) {
    formOutput.textContent = JSON.stringify(obj, null, 2);
  }
  announce('Form submitted');
});

demoForm?.addEventListener('reset', () => {
  if (formOutput) {
    formOutput.textContent = 'Form reset.';
  }
  announce('Form reset');
});

const overlayStatus = document.querySelector<HTMLElement>('#overlay-status');
const demoDialog = document.querySelector<HTMLElement & { open: boolean }>('#demo-dialog');
const demoDrawer = document.querySelector<HTMLElement & { open: boolean }>('#demo-drawer');

document.querySelector('#open-dialog-btn')?.addEventListener('click', () => {
  if (demoDialog) demoDialog.open = true;
});
document.querySelector('#dialog-cancel-btn')?.addEventListener('click', () => {
  if (demoDialog) demoDialog.open = false;
});
document.querySelector('#dialog-confirm-btn')?.addEventListener('click', () => {
  if (demoDialog) demoDialog.open = false;
  if (overlayStatus) overlayStatus.textContent = 'Last overlay action: dialog confirmed';
});

document.querySelector('#open-confirm-btn')?.addEventListener('click', async () => {
  const confirmed = await confirmDialog({
    heading: 'Delete Production Cluster',
    message: 'This action permanently deletes the cluster and cannot be undone.',
    confirmLabel: 'Delete Cluster',
    variant: 'danger',
    confirmText: 'DELETE',
  });
  if (overlayStatus) {
    overlayStatus.textContent = `Last overlay action: confirmDialog=${confirmed}`;
  }
});

document.querySelector('#open-drawer-btn')?.addEventListener('click', () => {
  if (demoDrawer) demoDrawer.open = true;
});
document.querySelector('#drawer-close-btn')?.addEventListener('click', () => {
  if (demoDrawer) demoDrawer.open = false;
});

document.querySelector('#show-toast-btn')?.addEventListener('click', () => {
  toast.show({
    tone: 'success',
    heading: 'Deployment Complete',
    message: 'Rollout v2.4 is live across 4 regions.',
    duration: 4000,
  });
});

// Seed initial persistent notifications for <be-notification-center>
notifications.push({
  tone: 'warning',
  title: 'Elevated P99 latency in us-east-1',
  message: 'Collector queue depth reached 82% for 2 minutes.',
  source: 'ingest-monitor',
  timestamp: '2m ago',
  actionLabel: 'Inspect Spans',
  announce: false,
});
notifications.push({
  tone: 'success',
  title: 'Rollout v2.4 completed',
  message: 'All 12 replicas healthy across 4 regions.',
  source: 'deploy-bot',
  timestamp: '14m ago',
  read: true,
  announce: false,
});

let notifPushCount = 0;
document.querySelector('#push-notification-btn')?.addEventListener('click', () => {
  notifPushCount += 1;
  const tones = ['info', 'success', 'warning', 'danger'] as const;
  const tone = tones[notifPushCount % tones.length]!;
  notifications.push({
    tone,
    title: `Alert #${notifPushCount}: ${tone.toUpperCase()} event`,
    message: 'Persistent notification added to the shared inbox store.',
    source: 'telemetry-engine',
    timestamp: 'Just now',
    actionLabel: 'View Details',
  });
  if (overlayStatus) {
    overlayStatus.textContent = `Last overlay action: pushed notification #${notifPushCount}`;
  }
});

for (const id of ['#demo-notif-drawer', '#demo-notif-popover']) {
  document.querySelector(id)?.addEventListener('be-notification-action', (e) => {
    const detail = (e as CustomEvent<{ id: string; item: { title: string } }>).detail;
    if (overlayStatus) {
      overlayStatus.textContent = `Last overlay action: notification action (${detail.item.title})`;
    }
  });
}

document.querySelector('#demo-menu')?.addEventListener('be-menu-select', (e) => {
  const value = (e as CustomEvent<{ value: string }>).detail.value;
  if (overlayStatus) overlayStatus.textContent = `Last overlay action: menu=${value}`;
});

// Phase 3: <be-data-table> demo
interface TelemetryRow {
  id: string;
  service: string;
  region: string;
  status: 'healthy' | 'degraded' | 'error';
  p99Ms: number;
  rps: number;
  payload: string;
}

const REGIONS = ['us-east-1', 'us-west-2', 'eu-central-1', 'ap-northeast-1'] as const;
const STATUSES = ['healthy', 'degraded', 'error'] as const;
const SERVICES = ['api-gateway', 'spectra-gql', 'spectra-flux', 'spectra-pg', 'auth-edge'] as const;

function makeTelemetryRows(count: number): TelemetryRow[] {
  const rows: TelemetryRow[] = new Array(count);
  for (let i = 0; i < count; i += 1) {
    rows[i] = {
      id: `req-${String(i + 1).padStart(6, '0')}`,
      service: SERVICES[i % SERVICES.length]!,
      region: REGIONS[i % REGIONS.length]!,
      status: STATUSES[i % 17 === 0 ? 2 : i % 7 === 0 ? 1 : 0]!,
      p99Ms: Number((4.2 + ((i * 13) % 180) + (i % 9) * 0.1).toFixed(1)),
      rps: 500 + ((i * 97) % 25000),
      payload: JSON.stringify({ traceId: `tr_${i + 1}`, retries: i % 3, shard: i % 8 }),
    };
  }
  return rows;
}

const tableColumns: BeTableColumn<TelemetryRow>[] = [
  { id: 'id', header: 'Request ID', accessorKey: 'id', width: 140, pin: 'left', mono: true, filterable: true },
  { id: 'service', header: 'Service', accessorKey: 'service', width: 150, grow: 1, filterable: true },
  {
    id: 'region',
    header: 'Region',
    accessorKey: 'region',
    width: 140,
    filterable: true,
    filterType: 'select',
    filterOptions: [...REGIONS],
  },
  {
    id: 'status',
    header: 'Status',
    accessorKey: 'status',
    width: 120,
    filterable: true,
    filterType: 'select',
    filterOptions: [...STATUSES],
  },
  {
    id: 'p99Ms',
    header: 'P99 (ms)',
    accessorKey: 'p99Ms',
    width: 120,
    numeric: true,
    mono: true,
    cell: ({ value }) => `${value} ms`,
  },
  {
    id: 'rps',
    header: 'Req/s',
    accessorKey: 'rps',
    width: 120,
    numeric: true,
    pin: 'right',
    cell: ({ value }) => Number(value).toLocaleString(),
  },
];

const demoTable = document.querySelector<BeDataTable<TelemetryRow>>('#demo-table');
const tableStatus = document.querySelector<HTMLElement>('#table-status');
let currentTableRows = makeTelemetryRows(500);

if (demoTable) {
  demoTable.columns = tableColumns;
  demoTable.getRowId = (row) => row.id;
  demoTable.renderSubRow = (row) => `Trace payload (${row.service}): ${row.payload}`;
  demoTable.data = currentTableRows;

  demoTable.addEventListener('be-row-click', (e) => {
    const detail = (e as CustomEvent<{ rowId: string; row: TelemetryRow }>).detail;
    demoTable.activeRowId = detail.rowId;
    if (tableStatus) {
      tableStatus.textContent = `Active row: ${detail.rowId} (${detail.row.service})`;
    }
  });

  document.querySelector('#table-mode-standard')?.addEventListener('click', () => {
    demoTable.manualPagination = false;
    demoTable.manualSorting = false;
    demoTable.manualFiltering = false;
    demoTable.paginated = false;
    demoTable.loading = false;
    currentTableRows = makeTelemetryRows(500);
    demoTable.data = currentTableRows;
  });

  document.querySelector('#table-mode-100k')?.addEventListener('click', () => {
    demoTable.manualPagination = false;
    demoTable.manualSorting = false;
    demoTable.manualFiltering = false;
    demoTable.paginated = false;
    demoTable.loading = false;
    currentTableRows = makeTelemetryRows(100_000);
    demoTable.data = currentTableRows;
    if (tableStatus) tableStatus.textContent = 'Loaded 100,000 virtualized rows';
  });

  document.querySelector('#table-stream-tick')?.addEventListener('click', () => {
    // Replace array immutably (Flux-style streaming tick) with updated latencies
    currentTableRows = currentTableRows.map((r, i) =>
      i % 5 === 0 ? { ...r, p99Ms: Number((r.p99Ms + 1.5).toFixed(1)), rps: r.rps + 42 } : r,
    );
    demoTable.data = currentTableRows;
  });

  document.querySelector('#table-mode-server')?.addEventListener('click', () => {
    demoTable.manualPagination = true;
    demoTable.manualSorting = true;
    demoTable.manualFiltering = true;
    demoTable.paginated = true;
    demoTable.pageSize = 20;
    demoTable.totalRows = 1000;
    demoTable.data = makeTelemetryRows(20);
    if (tableStatus) tableStatus.textContent = 'Server mode active (totalRows=1000)';
  });

  demoTable.addEventListener('be-table-state-change', (e) => {
    if (!demoTable.manualPagination) return;
    const state = (e as CustomEvent<{ pagination: { pageIndex: number; pageSize: number } }>).detail;
    demoTable.loading = true;
    setTimeout(() => {
      const start = state.pagination.pageIndex * state.pagination.pageSize;
      demoTable.data = makeTelemetryRows(state.pagination.pageSize).map((r, idx) => ({
        ...r,
        id: `srv-${String(start + idx + 1).padStart(5, '0')}`,
      }));
      demoTable.loading = false;
    }, 60);
  });

  document.querySelector('#table-bulk-export')?.addEventListener('click', () => {
    demoTable.exportCsv('selected', 'selected-telemetry.csv');
  });
}

// Phase 3.5: Observability Pack demo
const obsStatus = document.querySelector<HTMLElement>('#obs-status');
const spark1 = document.querySelector<BeSparkline>('#demo-sparkline-1');
const spark2 = document.querySelector<BeSparkline>('#demo-sparkline-2');
if (spark1) spark1.values = [82, 95, 110, 108, 125, 132, 129, 141, 143];
if (spark2) spark2.values = [26, 24, 22, 25, 21, 19.5, 20, 18.8, 18.4];

const demoCode = document.querySelector<BeCodeBlock>('#demo-code');
if (demoCode) {
  demoCode.code = [
    'SELECT service, percentile_cont(0.99) WITHIN GROUP (ORDER BY duration_ms) AS p99',
    'FROM telemetry_spans',
    "WHERE region = 'eu-central-1' AND status = 'ok'",
    'GROUP BY service',
    'ORDER BY p99 DESC',
    'LIMIT 25;',
  ].join('\n');
}

const demoWaterfall = document.querySelector<BeWaterfall>('#demo-waterfall');
if (demoWaterfall) {
  demoWaterfall.spans = [
    { id: 'sp-1', label: 'http.request /graphql', startMs: 0, durationMs: 42.5, depth: 0, tone: 'chart-1' },
    { id: 'sp-2', label: 'auth.verify_jwt', startMs: 1.2, durationMs: 4.8, depth: 1, tone: 'chart-2' },
    { id: 'sp-3', label: 'pg.query telemetry_spans', startMs: 7.0, durationMs: 28.4, depth: 1, tone: 'chart-3' },
    { id: 'sp-4', label: 'cache.write_result', startMs: 36.0, durationMs: 4.9, depth: 1, tone: 'chart-4' },
  ];
  demoWaterfall.addEventListener('be-span-click', (e) => {
    const span = (e as CustomEvent<{ span: { id: string; label: string } }>).detail.span;
    demoWaterfall.activeSpanId = span.id;
    if (obsStatus) obsStatus.textContent = `Last observability action: span=${span.id} (${span.label})`;
  });
}

const demoLogs = document.querySelector<BeLogViewer>('#demo-logs');
const demoJsonViewer = document.querySelector<HTMLElement & { data: unknown }>('#demo-json-viewer');
if (demoJsonViewer) {
  demoJsonViewer.data = {
    traceId: 'tr_94f81a2b00c1',
    service: 'spectra-pg',
    healthy: true,
    error: null,
    spans: [
      { id: 'sp-1', name: 'http.request', ms: 42.5, status: 'ok' },
      { id: 'sp-2', name: 'auth.verify', ms: 6.1, status: 'ok' },
      { id: 'sp-3', name: 'pg.query', ms: 28.4, status: 'slow' },
      { id: 'sp-4', name: 'cache.set', ms: 3.2, status: 'ok' },
    ],
  };
}

const demoFlow = document.querySelector<
  HTMLElement & { nodes: unknown[]; edges: unknown[]; activeNodeId: string }
>('#demo-flow');
if (demoFlow) {
  demoFlow.nodes = [
    { id: 'gw', label: 'API Gateway', kind: 'ingress', subtitle: 'us-east-1', metric: '142k/s', tone: 'success' },
    { id: 'auth', label: 'Auth Edge', kind: 'service', subtitle: 'jwt-verify', metric: '2.1ms', tone: 'success' },
    { id: 'pg', label: 'Spectra PG', kind: 'db', subtitle: 'primary-01', metric: '48.2ms', tone: 'warn' },
    { id: 'redis', label: 'Redis Cache', kind: 'cache', subtitle: 'hit 98.4%', metric: '0.8ms', tone: 'success' },
  ];
  demoFlow.edges = [
    { from: 'gw', to: 'auth', label: 'gRPC' },
    { from: 'auth', to: 'pg', label: 'SQL', tone: 'warn', animated: true },
    { from: 'auth', to: 'redis', label: 'GET' },
  ];
  demoFlow.addEventListener('be-node-select', (e) => {
    const detail = (e as CustomEvent<{ nodeId: string }>).detail;
    demoFlow.activeNodeId = detail.nodeId;
    const status = document.querySelector('#obs-status');
    if (status) status.textContent = `Last observability action: flow-node=${detail.nodeId}`;
  });
}
let logSeq = 1;
const LEVELS = ['debug', 'info', 'warn', 'error'] as const;
function makeLogEntries(count: number): BeLogEntry[] {
  const out: BeLogEntry[] = [];
  for (let i = 0; i < count; i += 1) {
    const id = logSeq++;
    out.push({
      id: `log-${id}`,
      timestamp: `12:00:${String(id % 60).padStart(2, '0')}.${String((id * 37) % 1000).padStart(3, '0')}`,
      level: LEVELS[id % 11 === 0 ? 3 : id % 5 === 0 ? 2 : id % 3 === 0 ? 0 : 1]!,
      source: id % 2 === 0 ? 'ingest' : 'query',
      message: `Processed batch #${id} (rows=${(id * 17) % 500}, latency=${(4 + (id % 20)).toFixed(1)}ms)`,
    });
  }
  return out;
}

if (demoLogs) {
  let logs = makeLogEntries(80);
  demoLogs.entries = logs;

  document.querySelector('#append-log-btn')?.addEventListener('click', () => {
    logs = [...logs, ...makeLogEntries(1)];
    demoLogs.entries = logs;
  });

  demoLogs.addEventListener('be-log-clear', () => {
    logs = [];
    demoLogs.entries = logs;
  });
}

const demoPalette = document.querySelector<BeCommandPalette>('#demo-palette');
if (demoPalette) {
  demoPalette.commands = [
    { id: 'nav-overview', label: 'Go to Overview', group: 'Navigation', shortcut: ['G', 'O'] },
    { id: 'nav-logs', label: 'Open Live Logs', group: 'Navigation', shortcut: ['G', 'L'] },
    { id: 'theme-dark', label: 'Switch to Dark Mode', group: 'Theme', keywords: ['night', 'color'] },
    { id: 'export-csv', label: 'Export Table as CSV', group: 'Actions', shortcut: ['E'] },
  ];
  demoPalette.addEventListener('be-command-select', (e) => {
    const cmd = (e as CustomEvent<{ command: { id: string; label: string } }>).detail.command;
    if (obsStatus) obsStatus.textContent = `Last observability action: command=${cmd.id}`;
  });
  document.querySelector('#open-palette-btn')?.addEventListener('click', () => {
    demoPalette.open = true;
  });
}

renderTheme(currentSpec, 'cobalt');
setActiveView(window.location.hash === '#studio' ? 'studio' : 'showcase', false);

// Responsive mobile header drawer (dogfooding <be-drawer>)
const pgHeader = document.querySelector<HTMLElement>('.pg-header');
const headerLinks = pgHeader?.querySelector<HTMLElement>('.pg-links') ?? null;
const headerControls = pgHeader?.querySelector<HTMLElement>('.pg-controls') ?? null;
const mobileMenuBtn = document.querySelector<HTMLElement>('#mobile-menu-btn');
const mobileNavDrawer = document.querySelector<BeDrawer>('#mobile-nav-drawer');
const mobileDrawerBody = document.querySelector<HTMLElement>('#mobile-drawer-body');
const mobileDrawerCloseBtn = document.querySelector<HTMLElement>('#mobile-drawer-close-btn');

if (pgHeader && headerLinks && headerControls && mobileMenuBtn && mobileNavDrawer && mobileDrawerBody) {
  const mobileMq = window.matchMedia('(max-width: 900px)');

  const syncHeaderPlacement = (isMobile: boolean): void => {
    if (isMobile) {
      mobileDrawerBody.append(headerControls, headerLinks);
    } else {
      if (mobileNavDrawer.open) {
        mobileNavDrawer.open = false;
      }
      pgHeader.insertBefore(headerLinks, mobileMenuBtn);
      pgHeader.insertBefore(headerControls, mobileMenuBtn);
    }
  };

  syncHeaderPlacement(mobileMq.matches);
  mobileMq.addEventListener('change', (e) => syncHeaderPlacement(e.matches));

  mobileMenuBtn.addEventListener('click', () => {
    mobileNavDrawer.open = true;
    mobileMenuBtn.setAttribute('aria-expanded', 'true');
  });

  mobileDrawerCloseBtn?.addEventListener('click', () => {
    mobileNavDrawer.open = false;
  });

  mobileNavDrawer.addEventListener('be-close', () => {
    mobileMenuBtn.setAttribute('aria-expanded', 'false');
  });
}

// Switch split-pane demo to vertical stacking on narrow screens
const demoSplit = document.querySelector<BeSplitPane>('#demo-split');
if (demoSplit) {
  const splitMq = window.matchMedia('(max-width: 640px)');
  const syncSplitOrientation = (isNarrow: boolean): void => {
    demoSplit.orientation = isNarrow ? 'vertical' : 'horizontal';
  };
  syncSplitOrientation(splitMq.matches);
  splitMq.addEventListener('change', (e) => syncSplitOrientation(e.matches));
}

// v1.7 Interactive Data Table (Data Bars, Sparklines, Deferred Sort & Reorder)
interface BenchmarkRow {
  id: string;
  name: string;
  stage: string;
  score: number;
  latencyMs: number;
  trend: number[];
}

const v17Table = document.querySelector<BeDataTable<BenchmarkRow>>('#demo-v17-table');
const v17TableStatus = document.querySelector<HTMLElement>('#v17-table-status');
const v17ToggleReorder = document.querySelector<HTMLElement>('#v17-toggle-reorder');

if (v17Table) {
  let benchmarkRows: BenchmarkRow[] = [
    { id: 'b1', name: 'Helix Therapeutics', stage: 'Series B', score: 42, latencyMs: 184, trend: [28, 31, 35, 34, 39, 42] },
    { id: 'b2', name: 'FoldBridge Bio', stage: 'Series A', score: 38, latencyMs: 92, trend: [22, 26, 29, 33, 36, 38] },
    { id: 'b3', name: 'Covalent Labs', stage: 'Seed', score: 31, latencyMs: 146, trend: [18, 21, 20, 25, 29, 31] },
    { id: 'b4', name: 'Aether Genomics', stage: 'Public', score: 27, latencyMs: 54, trend: [30, 29, 28, 26, 27, 27] },
    { id: 'b5', name: 'Strata Proteomics', stage: 'Series A', score: 24, latencyMs: 118, trend: [14, 16, 19, 21, 23, 24] },
    { id: 'b6', name: 'Lumen Assay', stage: 'Seed', score: 19, latencyMs: 210, trend: [12, 13, 15, 16, 18, 19] },
    { id: 'b7', name: 'Quanta Cell', stage: 'Series B', score: 15, latencyMs: 76, trend: [10, 11, 12, 14, 14, 15] },
  ];
  const dirtyIds = new Set<string>();

  const upvoteRow = (rowId: string) => {
    benchmarkRows = benchmarkRows.map((r) =>
      r.id === rowId ? { ...r, score: r.score + 5, trend: [...r.trend.slice(1), r.score + 5] } : r,
    );
    v17Table.data = benchmarkRows;
  };

  v17Table.sorting = [{ id: 'score', desc: true }];
  v17Table.pageSizeOptions = [5, 10, 25];
  v17Table.getRowId = (r) => r.id;
  v17Table.columns = [
    { id: 'name', header: 'Entity', accessorKey: 'name', width: 180, grow: 1, pin: 'left' },
    { id: 'stage', header: 'Stage', accessorKey: 'stage', width: 110 },
    {
      id: 'score',
      header: 'Score',
      accessorKey: 'score',
      width: 145,
      numeric: true,
      cell: ({ row, value }) => html`
        <span class="be-tabular" style="font-weight:600">${value}</span>
        <button
          type="button"
          style="padding:0.125rem 0.5rem;border:1px solid var(--be-border-strong);border-radius:var(--be-radius-subtle);background:var(--be-surface-raised);color:var(--be-text-primary);font-size:0.75rem;cursor:pointer;"
          @click=${() => upvoteRow(row.id)}
        >
          +5
        </button>
      `,
    },
    {
      id: 'latencyMs',
      header: 'Timing (ms)',
      accessorKey: 'latencyMs',
      width: 170,
      numeric: true,
      cell: ({ value, columnStats }) => {
        const ms = Number(value);
        const tone = ms > 160 ? 'danger' : ms > 110 ? 'warn' : 'success';
        return html`
          <be-data-bar
            .value=${ms}
            .max=${columnStats?.max ?? 220}
            label="${ms} ms"
            tone=${tone}
            variant="fill"
          ></be-data-bar>
        `;
      },
    },
    {
      id: 'trend',
      header: 'Trend',
      accessorKey: 'score',
      sortable: false,
      width: 120,
      cell: ({ row }) => html`
        <be-sparkline .values=${row.trend} width="96" height="22" label="${row.name} trend"></be-sparkline>
      `,
    },
  ];
  v17Table.data = benchmarkRows;

  v17Table.addEventListener('be-sort-stale-change', (e) => {
    const detail = (e as CustomEvent<BeSortStaleChangeDetail>).detail;
    if (v17TableStatus) {
      v17TableStatus.textContent =
        detail.count > 0
          ? `Order frozen · ${detail.count} pending ${detail.count === 1 ? 'update' : 'updates'} — click Re-sort or press R`
          : 'Sorted by Score (desc) · 0 pending updates';
    }
  });

  v17Table.addEventListener('be-sort-applied', (e) => {
    const detail = (e as CustomEvent<BeSortAppliedDetail>).detail;
    if (v17TableStatus) {
      v17TableStatus.textContent = `Re-sorted table (${detail.updatedCount} rows committed)`;
    }
  });

  v17Table.addEventListener('be-row-reorder', (e) => {
    const detail = (e as CustomEvent<BeRowReorderDetail<BenchmarkRow>>).detail;
    dirtyIds.add(detail.rowId);
    v17Table.dirtyRowIds = Array.from(dirtyIds);
    if (v17TableStatus) {
      v17TableStatus.textContent = `Reordered ${detail.row.name} to position ${detail.toIndex + 1}`;
    }
  });

  v17ToggleReorder?.addEventListener('click', () => {
    v17Table.reorderable = !v17Table.reorderable;
    v17ToggleReorder.textContent = v17Table.reorderable ? 'Disable Reorder Mode' : 'Enable Reorder Mode';
  });
}

// v1.7 Navigation, Disclosure, Overlays & Form Controls
const v17ControlsStatus = document.querySelector<HTMLElement>('#v17-controls-status');
const setV17Status = (msg: string) => {
  if (v17ControlsStatus) v17ControlsStatus.textContent = `Last control event: ${msg}`;
};

const v17Segmented = document.querySelector<BeSegmentedControl>('#v17-segmented');
v17Segmented?.addEventListener('be-change', (e) => {
  setV17Status(`segmented=${(e as CustomEvent<{ value: string }>).detail.value}`);
});

const v17Stepper = document.querySelector<BeStepper>('#v17-stepper');
v17Stepper?.addEventListener('be-step-change', (e) => {
  const d = (e as CustomEvent<{ index: number; value: string }>).detail;
  setV17Status(`step=${d.index + 1} (${d.value})`);
});

const v17SliderRigor = document.querySelector<BeSlider>('#v17-slider-rigor');
v17SliderRigor?.addEventListener('be-change', (e) => {
  setV17Status(`rigor=${(e as CustomEvent<{ value: number }>).detail.value}`);
});

const v17SliderAi = document.querySelector<BeSlider>('#v17-slider-ai');
v17SliderAi?.addEventListener('be-change', (e) => {
  setV17Status(`aiShare=${(e as CustomEvent<{ value: number }>).detail.value}%`);
});

const v17Combobox = document.querySelector<BeCombobox>('#v17-combobox');
if (v17Combobox) {
  v17Combobox.options = ['Seed', 'Series A', 'Series B', 'Bootstrapped', 'Public'];
  v17Combobox.values = ['Seed', 'Series A'];
  v17Combobox.addEventListener('be-change', (e) => {
    const d = (e as CustomEvent<BeComboboxChangeDetail>).detail;
    setV17Status(`stages=[${d.values.join(', ')}]`);
  });
}

const v17RadioGroup = document.querySelector<BeRadioGroup>('#v17-radio-group');
v17RadioGroup?.addEventListener('be-change', (e) => {
  setV17Status(`editorMode=${(e as CustomEvent<{ value: string }>).detail.value}`);
});

const v17FileUpload = document.querySelector<BeFileUpload>('#v17-file-upload');
v17FileUpload?.addEventListener('be-files-change', (e) => {
  const d = (e as CustomEvent<BeFilesChangeDetail>).detail;
  setV17Status(`files=${d.files.length}, rejected=${d.rejected.length}`);
});

const v17Accordion = document.querySelector<BeAccordion>('#v17-accordion');
document.querySelector('#v17-acc-expand')?.addEventListener('click', () => v17Accordion?.expandAll());
document.querySelector('#v17-acc-collapse')?.addEventListener('click', () => v17Accordion?.collapseAll());

const v17MaxDialog = document.querySelector<BeDialog>('#v17-max-dialog');
document.querySelector('#v17-open-max-dialog')?.addEventListener('click', () => {
  if (v17MaxDialog) v17MaxDialog.open = true;
});
document.querySelector('#v17-close-max-dialog')?.addEventListener('click', () => {
  if (v17MaxDialog) v17MaxDialog.open = false;
});
v17MaxDialog?.addEventListener('be-maximize-change', (e) => {
  setV17Status(`dialog maximized=${(e as CustomEvent<{ maximized: boolean }>).detail.maximized}`);
});

const usedTags = new Set(
  [...document.querySelectorAll('*')]
    .map((el) => el.tagName.toLowerCase())
    .filter((tag) => tag.startsWith('be-')),
);
void Promise.race([
  Promise.allSettled([...usedTags].map((tag) => customElements.whenDefined(tag))),
  new Promise((resolve) => setTimeout(resolve, 400)),
]).then(() => {
  requestAnimationFrame(() => document.body.classList.add('be-ready'));
});
