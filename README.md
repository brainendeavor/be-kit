# `@brainendeavor/be-kit`

BrainEndeavor's framework-agnostic, standards-based Web Components UI suite (`be-*`) built with **Lit 3**, **Strict TypeScript**, **OKLCH + `light-dark()` theming**, and **WCAG 2.2 AA accessibility**.

Designed for vanilla HTML, React 19 / Vue / Svelte apps, internal dashboards, and real-time admin/observability consoles (including Flux/Redux unidirectional stores).

## Features

- **AI-Ready OKLCH Theme Engine**: Compact JSON Theme Schema (`BeThemeSpec`) with automated 50–950 OKLCH ramp generation, sRGB gamut clamping, 6-color data-viz palette (`--be-chart-1..6`), and WCAG 2.2 AA contrast enforcement (≥ 4.5:1 text, ≥ 3:1 non-text/charts).
- **Controlled-State Interop**: All interactive components support both uncontrolled defaults and controlled prop-in / typed `be-*` event-out flows with cancelable transitions (`preventDefault()`).
- **Standards-First Primitives**: Built on Shadow DOM (`adoptedStyleSheets`), `ElementInternals`, native `<dialog>`, Popover API, and CSS Anchor Positioning (with an isolated, lazy-loaded fallback for pre-Baseline 2026 browsers).
- **Scoped Registry Ready**: Every component ships both a side-effect-free class export (`BeButton`) and an auto-registering entrypoint.
- **Accessibility Built In**: Shared cross-shadow ARIA helpers, W3C APG `RovingTabindexController`, throttled `LiveAnnouncer`, `forced-colors: active` support, `prefers-reduced-motion`, and ≥ 24×24px hit targets even in compact density.

## Quick Start

```bash
npm install
npm run dev        # Start interactive Playground & Theme Studio on http://localhost:4173
```

### Using the Theme Engine

```ts
import '@brainendeavor/be-kit/tokens.css';
import { applyTheme, setThemeMode, setThemeDensity } from '@brainendeavor/be-kit/theme';

applyTheme({
  name: 'Ops Console',
  accent: '#059669',
  neutral: { hue: 165, chroma: 0.01 },
  radius: 'md',
});

setThemeMode('dark');       // 'system' | 'light' | 'dark'
setThemeDensity('compact'); // 'comfortable' | 'compact'
```

## Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Run Playground & Theme Studio (Vite) |
| `npm run build` | Typecheck, build tree-shakeable ESM + `.d.ts` + `tokens.css`, and generate `custom-elements.json` |
| `npm test` | Run Vitest unit tests |
| `npm run test:e2e` | Run Playwright E2E, ARIA snapshot, and `@axe-core/playwright` audits |
| `npm run test:all` | Run typecheck, unit tests, and Playwright E2E tests |

## Architecture & Roadmap

See [docs/PLAN.md](./docs/PLAN.md) for the full architecture, component scope, and phased delivery roadmap.
