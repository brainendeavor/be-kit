import './styles.css';
import {
  DEFAULT_THEME_SPEC,
  RAMP_STEPS,
  announce,
  applyTheme,
  confirmDialog,
  formatOklch,
  getThemePromptTemplate,
  setThemeDensity,
  setThemeMode,
  toast,
  validateThemeSpec,
  type BeDensityMode,
  type BeRadiusPreset,
  type BeThemeMode,
  type BeThemeSpec,
} from '@brainendeavor/be-kit';

const PRESETS: Record<string, BeThemeSpec> = {
  default: DEFAULT_THEME_SPEC,
  emerald: {
    ...DEFAULT_THEME_SPEC,
    name: 'Emerald Ops',
    accent: '#059669',
    neutral: { hue: 165, chroma: 0.01 },
  },
  amber: {
    ...DEFAULT_THEME_SPEC,
    name: 'Amber Telemetry',
    accent: '#d97706',
    neutral: { hue: 55, chroma: 0.012 },
  },
  violet: {
    ...DEFAULT_THEME_SPEC,
    name: 'Violet Console',
    accent: '#7c3aed',
    neutral: { hue: 280, chroma: 0.014 },
  },
};

let currentSpec: BeThemeSpec = { ...DEFAULT_THEME_SPEC };

const modeSelect = document.querySelector<HTMLSelectElement>('#mode-select')!;
const densitySelect = document.querySelector<HTMLSelectElement>('#density-select')!;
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

function renderTheme(spec: BeThemeSpec): void {
  currentSpec = spec;
  const compiled = applyTheme(spec);

  themeNameInput.value = spec.name;
  accentPicker.value = spec.accent;
  accentHex.value = spec.accent;
  neutralHue.value = String(spec.neutral?.hue ?? 255);
  neutralHueVal.textContent = neutralHue.value;
  neutralChroma.value = String(spec.neutral?.chroma ?? 0.012);
  neutralChromaVal.textContent = neutralChroma.value;
  radiusSelect.value = spec.radius ?? 'md';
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

document.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.preset ?? 'default';
    const preset = PRESETS[key];
    if (preset) {
      jsonErrorEl.hidden = true;
      renderTheme(preset);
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

document.querySelector<HTMLButtonElement>('#copy-prompt-btn')!.addEventListener('click', async () => {
  await navigator.clipboard?.writeText(getThemePromptTemplate());
  announce('Copied LLM theme prompt to clipboard');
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

document.querySelector('#demo-menu')?.addEventListener('be-menu-select', (e) => {
  const value = (e as CustomEvent<{ value: string }>).detail.value;
  if (overlayStatus) overlayStatus.textContent = `Last overlay action: menu=${value}`;
});

renderTheme(currentSpec);
