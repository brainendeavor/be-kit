# Using `@brainendeavor/be-kit` — AI Coding Agent Guide

`@brainendeavor/be-kit` is a framework-agnostic Web Components UI suite (`be-*`) built with Lit 3, OKLCH + `light-dark()` theming, and WCAG 2.2 AA accessibility.

For the full component API, attributes, events, slots, CSS parts, and `--be-*` tokens, read:
- `node_modules/@brainendeavor/be-kit/dist/llms.txt` (compact index)
- `node_modules/@brainendeavor/be-kit/dist/llms-full.txt` (complete API reference)
- `node_modules/@brainendeavor/be-kit/dist/theme.schema.json` (JSON Schema for `BeThemeSpec`)

---

## 1. Setup & Imports

### Always Load Design Tokens Once
```ts
import '@brainendeavor/be-kit/tokens.css';
```
`tokens.css` wraps all defaults in `@layer be-tokens`, so consumer CSS can override any `--be-*` custom property cleanly without `!important`.

### Choose an Import Strategy
- **Tree-shakeable per-component imports (recommended for bundlers)**:
  ```ts
  import '@brainendeavor/be-kit/components/button';
  import '@brainendeavor/be-kit/components/card';
  import '@brainendeavor/be-kit/components/data-table';
  import '@brainendeavor/be-kit/observability'; // optional observability pack
  ```
- **Vanilla HTML / zero-bundler autoloader**:
  ```html
  <link rel="stylesheet" href="@brainendeavor/be-kit/tokens.css" />
  <script type="module" src="@brainendeavor/be-kit/autoloader"></script>
  ```
- **React 19 TypeScript JSX support** (add once in your entry file or `vite-env.d.ts`):
  ```ts
  import '@brainendeavor/be-kit/jsx';
  ```

---

## 2. Critical Web Component Rules (Avoid These Pitfalls)

### A. Properties vs. Attributes
- **Primitive values** (`variant="primary"`, `size="sm"`, `disabled`, `open`, `label="Services"`) work as HTML attributes or JSX props.
- **Arrays, objects, and functions** (`columns`, `data`, `commands`, `entries`, `spans`, `items`, `values`, `options`, `getRowId`, `renderSubRow`, `highlighter`) **MUST be set as JavaScript properties**:
  - **React 19 JSX**: `<be-data-table columns={cols} data={rows} />` works natively.
  - **Vanilla JS/HTML**: `tableEl.columns = cols; tableEl.data = rows;` (NEVER `data='[...]'`).
  - **Vue 3**: Use `.prop` modifier (`:data.prop="rows"`) or configure `isCustomElement: (tag) => tag.startsWith('be-')` in Vite/Vue compiler options.
  - **Svelte 5**: `<be-data-table {columns} {data} />` binds properties automatically.

### B. Custom Event Binding (`be-*`)
All component events are `CustomEvent`s prefixed with `be-*` (`bubbles: true, composed: true`).
- **React 19 JSX**: `onbe-change={(e) => ...}`, `onbe-row-click={(e) => ...}`
- **Vanilla JS**: `el.addEventListener('be-change', (e) => ...)`
- **Vue 3**: `@be-change="handleChange"`
- **Svelte 5**: `onbe-change={(e) => ...}`

### C. Controlled State (Flux / Redux / React)
State-changing events (`be-change`, `be-tab-change`, `be-open-change`, `be-request-close`, `be-expand-change`, `be-dismiss`, `be-collapse-change`, `be-nav-select`, `be-resize`) are **cancelable**. Call `e.preventDefault()` to prevent internal mutation and update the prop from your store instead:
```ts
el.addEventListener('be-tab-change', (e) => {
  e.preventDefault();
  store.dispatch({ type: 'SET_TAB', active: e.detail.active });
});
```

### D. Styling Across Shadow DOM
- **NEVER** target internal Shadow DOM classes (e.g., `.be-button .button` will not match).
- **DO** override semantic tokens (`--be-accent-primary`, `--be-surface-raised`, `--be-radius-md`, etc.) or component-local tokens (`--be-table-height`, `--be-log-height`, `--be-drawer-width`, `--be-code-max-height`, `--be-icon-size`, `--be-topbar-height`, `--be-nav-width`).
- **DO** use `::part(...)` for targeted overrides (e.g., `be-button::part(base) { ... }`).

### E. Icons (`<be-icon>`)
Built-in chrome icons (`x`, `check`, `chevron-down`, `chevron-right`, `search`, `copy`, `info`, `alert-triangle`, `alert-circle`, `check-circle`, `bell`, `menu`, `panel-left`, `sun`, `moon`, etc.) work out of the box. For additional app icons, **register them** rather than guessing names:
```ts
import { registerIcon, registerIconLibrary } from '@brainendeavor/be-kit/components/icon';

// Single icon
registerIcon('bolt', '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>');

// Or pluggable library (e.g., Lucide via CDN or local sprite)
registerIconLibrary(
  'lucide',
  async (name) => {
    const res = await fetch(`https://unpkg.com/lucide-static/icons/${name}.svg`);
    return res.ok ? res.text() : null;
  },
  { setAsDefault: true },
);
```

### F. Imperative Helpers
Use built-in imperative helpers instead of manually mounting dialog/toast elements when appropriate:
```ts
import { confirmDialog } from '@brainendeavor/be-kit/components/dialog';
import { toast } from '@brainendeavor/be-kit/components/toast';

const ok = await confirmDialog({
  heading: 'Delete Cluster',
  message: 'This action cannot be undone.',
  variant: 'danger',
  confirmText: 'DELETE',
});
if (ok) {
  toast.show({ tone: 'success', heading: 'Deleted', message: 'Cluster removed.' });
}
```

---

## 3. Theming & Dark Mode

```ts
import '@brainendeavor/be-kit/tokens.css';
import {
  THEME_PRESETS,
  applyTheme,
  compileTheme,
  validateThemeSpec,
  setThemeMode,
  setThemeDensity,
} from '@brainendeavor/be-kit/theme';

// Apply a shipped built-in preset (cobalt | emerald | amber | violet | spectra | crimson)
applyTheme(THEME_PRESETS.spectra); // cyan + 45° angular cut corners

// Or validate & apply a custom theme spec
const result = validateThemeSpec({
  name: 'Ops Console',
  accent: '#059669',
  neutral: { hue: 165, chroma: 0.01 },
  radius: 'cut-lg', // 'none' | 'sm' | 'md' | 'lg' | 'full' | 'cut-sm' | 'cut' | 'cut-lg' | 'cut-xl'
  density: 'compact',
});

if (result.valid) {
  const compiled = applyTheme(result.spec);
  // compiled.audit contains WCAG 2.2 AA contrast ratios for light & dark modes
  // compiled.css can also be written to a static .css file for zero-FOUC SSR
}

setThemeMode('dark');       // 'system' | 'light' | 'dark' -> sets data-theme
setThemeDensity('compact'); // 'comfortable' | 'compact' -> sets data-density
```

You can also toggle mode/density purely via HTML attributes on `<html>` or any container:
```html
<html data-theme="dark" data-density="compact">
```

---

## 4. Typography, Decoupled Font Presets & Attributions

Font pairings (`fontPreset`) are decoupled from color themes. Each shipped preset in `THEME_PRESETS` specifies a curated open-source default (`cobalt` → `geist`, `emerald` → `ibm-plex`, `amber` → `atkinson`, `violet` → `red-hat`, `spectra` → `hud`, `crimson` → `source`), and you can mix any theme with any font preset (`geist | ibm-plex | atkinson | red-hat | hud | source | inter | mono | system`) or explicit `fonts.sans` / `fonts.mono` overrides:

```ts
import {
  THEME_PRESETS,
  applyTheme,
  getThemeFontAttributions,
  loadThemeFonts,
} from '@brainendeavor/be-kit/theme';

// Mix any theme preset with any font preset
const spec = { ...THEME_PRESETS.spectra, fontPreset: 'mono' as const };
applyTheme(spec);

// Optional: self-host via @fontsource (recommended for offline/air-gapped consoles)
// import '@fontsource/intel-one-mono/400.css';
// import '@fontsource/intel-one-mono/600.css';

// Or opt in to Google Fonts CSS2 loading (never called automatically by applyTheme)
loadThemeFonts(spec);

// Retrieve structured SIL OFL-1.1 license & copyright attributions for your UI
const attributions = getThemeFontAttributions(spec);
```

All curated font presets use freely licensed open-source typefaces (**SIL OFL-1.1**) with graceful OS fallbacks and zero forced OpenType overrides. See `THIRD_PARTY_NOTICES.md` for full font attributions.
