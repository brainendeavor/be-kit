import './fonts.js';
import './styles.css';
import '@brainendeavor/be-kit/observability';
import type { BeCodeBlock, BeSparkline } from '@brainendeavor/be-kit/observability';
import {
  THEME_PRESETS,
  applyTheme,
  setThemeMode,
  toast,
  type BeDrawer,
  type BeThemeMode,
  type BeThemePresetId,
} from '@brainendeavor/be-kit';

const modeSelect = document.querySelector<HTMLSelectElement>('#landing-mode-select');

modeSelect?.addEventListener('change', () => {
  setThemeMode(modeSelect.value as BeThemeMode);
});

// Background fetch of latest published npm version (keeps build-time package.json version as fallback)
const versionEl = document.querySelector<HTMLElement>('#be-kit-version');
if (versionEl && typeof fetch === 'function') {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 3000);
  fetch('https://registry.npmjs.org/@brainendeavor/be-kit/latest', {
    signal: controller.signal,
    headers: { Accept: 'application/json' },
  })
    .then((res) => (res.ok ? res.json() : null))
    .then((data: { version?: unknown } | null) => {
      if (typeof data?.version === 'string' && /^\d+\.\d+\.\d+/.test(data.version)) {
        versionEl.textContent = `v${data.version}`;
      }
    })
    .catch(() => {
      // Keep build-time package.json version on offline/network errors
    })
    .finally(() => window.clearTimeout(timeout));
}

const presetButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-landing-preset]')];

function selectPreset(id: BeThemePresetId) {
  const spec = THEME_PRESETS[id] ?? THEME_PRESETS.cobalt;
  applyTheme(spec);
  for (const btn of presetButtons) {
    btn.classList.toggle('pg-btn-primary', btn.dataset.landingPreset === id);
  }
}

for (const btn of presetButtons) {
  btn.addEventListener('click', () => {
    selectPreset((btn.dataset.landingPreset ?? 'cobalt') as BeThemePresetId);
  });
}

selectPreset('cobalt');

const sparkline = document.querySelector<BeSparkline>('#landing-sparkline');
if (sparkline) {
  sparkline.values = [24, 21, 19, 26, 22, 18, 17, 20, 19, 16, 18, 17, 15, 18.4];
}

document.querySelector('#landing-toast-btn')?.addEventListener('click', () => {
  toast.show({
    tone: 'success',
    heading: 'be-kit is live',
    message: 'OKLCH tokens, light-dark() modes, and Shadow DOM components ready.',
  });
});

const SNIPPETS: Record<string, string> = {
  'qs-esm': `import '@brainendeavor/be-kit/tokens.css';
import '@brainendeavor/be-kit/components/button';
import '@brainendeavor/be-kit/components/data-table';
import '@brainendeavor/be-kit/observability';`,

  'qs-react': `import '@brainendeavor/be-kit/tokens.css';
import '@brainendeavor/be-kit/components/button';
import '@brainendeavor/be-kit/components/data-table';
import '@brainendeavor/be-kit/jsx'; // strict React 19 TSX types

export function Services({ columns, rows }) {
  return (
    <be-data-table
      label="Services"
      selectable
      columns={columns}
      data={rows}
      onbe-row-click={(e) => console.log(e.detail.rowId)}
    />
  );
}`,

  'qs-html': `<link rel="stylesheet" href="https://esm.sh/@brainendeavor/be-kit/tokens.css" />
<script type="module" src="https://esm.sh/@brainendeavor/be-kit/autoloader"></script>

<be-card elevated>
  <strong slot="header">Cluster Health</strong>
  <be-badge tone="success" dot pulse>Healthy</be-badge>
</be-card>`,

  'qs-theme': `import '@brainendeavor/be-kit/tokens.css';
import { applyTheme, THEME_PRESETS, setThemeMode, setThemeDensity } from '@brainendeavor/be-kit/theme';

applyTheme(THEME_PRESETS.spectra); // or override fontPreset: { ...THEME_PRESETS.spectra, fontPreset: 'mono' }
setThemeMode('dark');              // 'system' | 'light' | 'dark'
setThemeDensity('compact');        // 'comfortable' | 'compact'`,

  'qs-ai': `# Inspect any component API in compact Markdown
npx @brainendeavor/be-kit docs be-data-table

# Validate a BeThemeSpec JSON & run WCAG 2.2 AA contrast audit
npx @brainendeavor/be-kit theme validate be-theme.json

# Compile static zero-FOUC theme CSS
npx @brainendeavor/be-kit theme build be-theme.json --out src/be-theme.css

# Install portable Agent Skills (SKILL.md) + AGENTS.md snippet
npx @brainendeavor/be-kit init-ai`,
};

for (const [id, code] of Object.entries(SNIPPETS)) {
  const el = document.querySelector<BeCodeBlock>(`#${id}`);
  if (el) el.code = code;
}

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
