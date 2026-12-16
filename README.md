<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/brand/logo-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/brand/logo-light.svg" />
    <img src="./assets/brand/logo-light.svg" alt="be-kit" width="192" height="64" />
  </picture>
</p>

# `@brainendeavor/be-kit`

BrainEndeavor's framework-agnostic, standards-based Web Components UI suite (`be-*`) built with **Lit 3**, **Strict TypeScript**, **OKLCH + `light-dark()` theming**, and **WCAG 2.2 AA accessibility**.

**Live Playground & Theme Studio**: [https://be-kit.brainendeavor.com](https://be-kit.brainendeavor.com) · **AI Reference**: [llms.txt](https://be-kit.brainendeavor.com/llms.txt) · [llms-full.txt](https://be-kit.brainendeavor.com/llms-full.txt) · [theme.schema.json](https://be-kit.brainendeavor.com/theme.schema.json)

Designed for vanilla HTML, React 19 / Vue 3 / Svelte 5 apps, internal dashboards, and real-time admin/observability consoles (including Flux/Redux unidirectional stores).

## Features

- **AI-Ready OKLCH Theme Engine**: Compact JSON Theme Schema (`BeThemeSpec`) with automated 50–950 OKLCH ramp generation, sRGB gamut clamping, 6-color data-viz palette (`--be-chart-1..6`), `--be-font-mono` / `tabular-nums`, and WCAG 2.2 AA contrast enforcement (≥ 4.5:1 text, ≥ 3:1 non-text/charts).
- **Controlled-State Interop**: All interactive components support both uncontrolled defaults and controlled prop-in / typed `be-*` event-out flows with cancelable transitions (`preventDefault()`).
- **20 P0 Core UI Primitives**: `<be-icon>`, `<be-app-shell>` / `<be-nav-group>` / `<be-nav-item>`, `<be-card>`, `<be-badge>`, `<be-alert>`, `<be-spinner>`, `<be-tabs>`, `<be-empty-state>`, `<be-button>`, `<be-input>`, `<be-textarea>`, `<be-checkbox>`, `<be-switch>`, `<be-select>` / `<be-option>`, `<be-dialog>` + `confirmDialog()`, `<be-drawer>`, `<be-popover>`, `<be-tooltip>`, `<be-menu>`, and `<be-toast>` + `toast.show()`.
- **Killer `<be-data-table>`**: 100k+ virtualized rows (`@tanstack/table-core` + `@tanstack/virtual-core`), ARIA `role="grid"`, sticky pinned & drag-resizable columns, multi-sort, global + per-column filters with chips, expandable sub-rows, live streaming scroll/selection preservation, server-side mode, zero-dep RFC 4180 CSV export, and lazy-loaded `.xlsx` (`write-excel-file`).
- **Developer & Observability Pack (`@brainendeavor/be-kit/observability`)**: `<be-copy-button>`, `<be-code-block>`, `<be-kbd>`, `<be-split-pane>`, `<be-command-palette>`, `<be-stat>`, `<be-progress>`, `<be-sparkline>`, virtualized auto-tail `<be-log-viewer>`, and `<be-waterfall>`.
- **Zero-Friction Distribution**: Tree-shakeable per-component subpaths, `MutationObserver` autoloader (`@brainendeavor/be-kit/autoloader`), Custom Elements Manifest (`custom-elements.json`), and auto-generated React 19 JSX declarations (`@brainendeavor/be-kit/jsx`).

## Usage

### Tree-Shakeable Per-Component Imports

```ts
import '@brainendeavor/be-kit/tokens.css';
import '@brainendeavor/be-kit/components/button';
import '@brainendeavor/be-kit/components/data-table';
import '@brainendeavor/be-kit/observability';
```

### Vanilla HTML Autoloader

```html
<link rel="stylesheet" href="@brainendeavor/be-kit/tokens.css" />
<script type="module" src="@brainendeavor/be-kit/autoloader"></script>
```

### React 19 TypeScript JSX Support

```ts
import '@brainendeavor/be-kit/jsx';
```

See [examples/vanilla-flux-dashboard.html](./examples/vanilla-flux-dashboard.html), [examples/react-19-dashboard.tsx](./examples/react-19-dashboard.tsx), [examples/vue-3-dashboard.vue](./examples/vue-3-dashboard.vue), [examples/svelte-5-dashboard.svelte](./examples/svelte-5-dashboard.svelte), and [examples/theme-brand-setup.ts](./examples/theme-brand-setup.ts).

### Theme Engine

```ts
import '@brainendeavor/be-kit/tokens.css';
import { applyTheme, THEME_PRESETS, setThemeMode, setThemeDensity } from '@brainendeavor/be-kit/theme';

// Use a curated preset or pass a custom BeThemeSpec
applyTheme(THEME_PRESETS.emerald);

setThemeMode('dark');       // 'system' | 'light' | 'dark'
setThemeDensity('compact'); // 'comfortable' | 'compact'
```

## Using with AI Coding Agents

`be-kit` ships first-class, zero-drift metadata for AI coding agents (Antigravity, Claude Code, Cursor, Codex, Copilot):

- **Compact & Full AI Docs**: `@brainendeavor/be-kit/llms.txt`, `@brainendeavor/be-kit/llms-full.txt`, and `@brainendeavor/be-kit/AGENTS.md` (also hosted at `https://be-kit.brainendeavor.com/llms.txt`).
- **Portable Agent Skills**: Bundled in `skills/be-kit/SKILL.md` and `skills/be-kit-theming/SKILL.md`, or install into your repo with `npx @brainendeavor/be-kit init-ai`.
- **Theme JSON Schema**: `@brainendeavor/be-kit/theme.schema.json` for IDE autocomplete and structured LLM theme generation.
- **Prompt Cookbook**: Ready-to-paste prompts in [docs/AI_PROMPTS.md](./docs/AI_PROMPTS.md).
- **Zero-Dep CLI**:
  ```bash
  npx @brainendeavor/be-kit docs be-data-table
  npx @brainendeavor/be-kit theme validate be-theme.json
  npx @brainendeavor/be-kit theme build be-theme.json --out src/be-theme.css
  npx @brainendeavor/be-kit init-ai
  ```

## Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Run Playground & Theme Studio on `http://localhost:4173` |
| `npm run build` | Typecheck, build tree-shakeable ESM + `.d.ts` + `tokens.css` + `custom-elements.json` + `jsx.d.ts` |
| `npm run check:bundle` | Verify standalone tree-shaking and gzipped bundle-size budget |
| `npm test` | Run Vitest unit tests |
| `npm run test:e2e` | Run Playwright E2E, ARIA snapshot, and `@axe-core/playwright` audits |
| `npm run test:all` | Run build, bundle check, unit tests, and Playwright E2E tests |

## Architecture & Roadmap

See [docs/PLAN.md](./docs/PLAN.md) for the complete architecture and verification plan.

## Credits & Third-Party Attributions

`be-kit` is built on top of outstanding open-source projects and web standards:

- **[Lit](https://lit.dev/)** (`BSD-3-Clause`) — Web Components runtime & reactive templates
- **[TanStack Table Core](https://tanstack.com/table)** & **[TanStack Virtual Core](https://tanstack.com/virtual)** (`MIT`) — headless table engine & 100k-row / log-stream virtualization
- **[write-excel-file](https://gitlab.com/catamphetamine/write-excel-file)** (`MIT`) — lazy-loaded browser `.xlsx` export
- **[Lucide](https://lucide.dev/)** (`ISC`) — icon library adapter & stroke geometry conventions
- **[Oklab / OKLCH](https://bottosson.github.io/posts/oklab/)** by Björn Ottosson — perceptual color space math for ramps & WCAG contrast enforcement
- **[Vite](https://vite.dev/)**, **[Vitest](https://vitest.dev/)**, **[TypeScript](https://www.typescriptlang.org/)**, **[Custom Elements Manifest Analyzer](https://custom-elements-manifest.open-wc.org/)**, **[Playwright](https://playwright.dev/)**, and **[axe-core](https://github.com/dequelabs/axe-core)** — build, typing, manifest generation, and automated accessibility testing

See [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) for full license attributions.

## License

[MIT](./LICENSE) © 2026 BrainEndeavor
