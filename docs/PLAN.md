# BrainEndeavor `be-kit` (`be-*`) Web Components UI Suite — Architecture & Implementation Plan

## Goal
Build **`be-kit`** (`@brainendeavor/be-kit`), a reusable, framework-agnostic, standards-based Web Components UI suite for **BrainEndeavor** (`be-*`) tailored for **vanilla HTML, multi-framework apps, internal dashboards, and real-time admin/observability consoles**, featuring:
1. A **consistent, AI-ready theme engine** built on modern CSS (`oklch()`, `light-dark()`, CSS Custom Properties, `@layer`, `::part()`) and a structured Design Token schema (including monospace/tabular-nums and WCAG-checked data-viz tokens).
2. A **controlled-state-friendly set of core UI primitives** (App Shell, Menus, Form Controls, Overlays, Inline Alerts, and Display) leveraging native browser APIs (`ElementInternals`, `<dialog>`, Popover API, CSS Anchor Positioning).
3. A **killer `<be-data-table>` component** capable of 100k+ virtualized rows, live streaming updates, expandable sub-rows, master-detail row selection, sorting, filtering, pinned/resizable columns, server-side pagination/sorting, and CSV/Excel export.
4. A **tree-shakeable Developer & Observability Pack** (`@brainendeavor/be-kit/observability`) with zero heavy dependencies for code viewers, split panes, command palettes, KPI stats/sparklines, virtualized live log viewers, and timeline waterfalls.

---

## Architecture & Technical Decisions

| Layer | Choice | Rationale |
| :--- | :--- | :--- |
| **Component Authoring** | **Lit 3 + Strict TypeScript** | ~5 KB runtime, fast tagged-template rendering, Shadow DOM encapsulation (`adoptedStyleSheets`, zero FOUC), first-class SSR & React 19 / Vue / Svelte / vanilla HTML interop. |
| **State Interop Invariant** | **Controlled & Uncontrolled (Flux-Friendly)** | All interactive components accept properties in, emit typed `be-*` events (`bubbles: true, composed: true`) out, and honor `event.preventDefault()` on cancelable transitions (`be-request-close`, `be-change`, `be-tab-change`, etc.) so Flux/Redux/signal stores can be the single source of truth without fighting internal state. |
| **Tag Prefix & Namespace** | `be-*` (`--be-*` tokens, `be-*` events) | Branded for BrainEndeavor, short, and avoids generic `ui-*` collisions. Dual entrypoints per component: class-only (`be-button.ts`, no side effects) and auto-registering (`button/index.ts`) for Scoped Custom Element Registry compatibility. |
| **Theming & AI Enablement** | **W3C Design Token JSON + `oklch()` + `light-dark()`** | Custom properties and `color-scheme` pierce Shadow DOM automatically; `@layer` scopes light-DOM `tokens.css` for clean consumer overrides. Includes sRGB gamut mapping + WCAG 2.1 AA contrast guard across semantic, status, and 6-color data-viz tokens. |
| **Icons** | **`<be-icon>` Pluggable Registry + Tree-shakeable Lucide (ISC) + inline chrome SVGs** | ~15–20 tiny inline SVGs for internal component chrome (zero network/FOUC). `<be-icon>` resolves from a pluggable registry (`registerIcon` / `registerIconLibrary`) with a tree-shakeable Lucide adapter (`@brainendeavor/be-kit/icons/lucide`) and opt-in lazy loading — never bundling all 1,500+ icons by default. |
| **Positioning (Overlays & Menus)** | **Native Popover API + CSS Anchor Positioning + lazy JS fallback** | Trigger wrapper and floating surface share the component's Shadow DOM so CSS `anchor-name` stays cleanly tree-scoped. If `!CSS.supports('position-anchor', '--a')`, dynamically imports an isolated ~50-line zero-dep fallback (`src/internal/anchor-fallback.ts`) that is never loaded on modern browsers and trivial to delete once Baseline 2026 is widely available. |
| **Table & Log Virtualization** | **`@tanstack/lit-table` + `@tanstack/lit-virtual`** *(fallback: core + Lit `ReactiveController`)* | MIT-licensed headless state + virtualization core shared by `<be-data-table>` and `<be-log-viewer>`. Renders tables via ARIA `role="grid"` + CSS Grid/Flex + `translateY()` virtual rows. Supports `string \| HTMLElement \| TemplateResult` cell/sub-row renderers for zero-Lit framework interop. |
| **Excel / CSV Export** | **Zero-dep RFC 4180 CSV + lazy-loaded `write-excel-file` (MIT)** | CSV export works out of the box with 0 KB overhead; `.xlsx` generation dynamically imports `write-excel-file` (~20 KB gzipped, browser-native, zero Node polyfills) only when triggered. |
| **Repo, Build & Exports** | **Single `npm` package + Vite (Library Mode) + Custom Elements Manifest** | Single-package repo (`src/`, `playground/`, `examples/`). Tree-shakeable per-component ESM imports, `@brainendeavor/be-kit/observability` barrel subpath, optional `MutationObserver` autoloader bundle for vanilla HTML, and auto-generated `custom-elements.json` + React 19 / JSX `IntrinsicElements` `.d.ts`. |
| **Accessibility (WCAG 2.2 AA)** | **Shadow DOM ARIA + Roving Tabindex + Throttled `LiveAnnouncer`** | Shared internal utilities (`aria.ts`, `roving-tabindex.ts`, `live-announcer.ts`) prevent double announcements, bridge cross-shadow ARIA where needed, implement APG keyboard patterns + focus restoration, and throttle live announcements so streaming consoles never spam screen readers. Supports `forced-colors: active`, `prefers-reduced-motion`, ≥ 24×24px hit targets, and 3:1 non-text + 4.5:1 text contrast. |
| **Testing** | **Vitest + Playwright + ARIA Snapshots + `@axe-core/playwright`** | Unit tests (OKLCH math, 4.5:1 + 3:1 contrast guard, CSV escaping, table/store helpers) + real-browser verification for Shadow DOM forms, controlled-state interop, computed ARIA trees (`toMatchAriaSnapshot`), keyboard-only journeys, `forced-colors`/`reduced-motion` emulation, 100k-row scrolling, and WCAG AA accessibility. |

> **Standards & Browser Policy:** Follow **Modern Web Guidance** Baseline patterns during implementation. Target **Baseline Widely Available**, using **Baseline 2026** features (`light-dark()`, Popover API, CSS Anchor Positioning) with isolated, lazy-loaded feature-detected fallbacks where needed. Respect `prefers-reduced-motion: reduce` on all animations (including pulse indicators, drawers, and transitions).

---

## Component Scope

### 1. Theme Engine & AI-Enabled Token Layer
- **Two-tier tokens**:
  - Primitive scales (`oklch` ramps, spacing, typography, radii, shadows) mapped to semantic tokens (`--be-surface-bg`, `--be-surface-raised`, `--be-text-primary`, `--be-border-subtle`, `--be-accent-primary`).
  - **Typography & Telemetry**: `--be-font-sans`, `--be-font-mono` (monospace stack), and a `tabular-nums` (`font-variant-numeric: tabular-nums`) convention/utility for numeric metrics, latencies, timestamps, and IDs.
  - **Status & Data-Viz**: `--be-status-success`, `--be-status-warn`, `--be-status-danger`, `--be-status-info`, `--be-status-neutral`, plus a **6-color WCAG-checked qualitative palette** (`--be-chart-1` through `--be-chart-6`) derived via OKLCH for both light and dark modes.
- **AI Theme Enablement**:
  - **JSON Theme Schema**: A compact, strongly-typed theme specification (seed colors, chroma/neutral tint, radius scale, font stacks, density) that compiles to clean CSS custom properties.
  - **Built-in OKLCH Ramp, sRGB Gamut Clamping & Contrast Guard**: Programmatically derives accessible 50–950 ramps and chart palettes, clamps out-of-gamut chroma, and validates WCAG 2.1/2.2 AA contrast ratios — both **≥ 4.5:1** for text/surface pairs and **≥ 3:1** for non-text UI boundaries, focus rings (`--be-focus-ring`), and `--be-chart-1..6` series — so AI-generated themes never produce unreadable pairs.
  - **Visual & Motion Accessibility**: `rem`-based type/spacing tokens for 200% zoom, `forced-colors: active` safe transparent borders/outlines, ≥ 24×24px interactive hit targets even in `compact` density, no color-only status indicators, and `prefers-reduced-motion: reduce` support.
  - **LLM-Ready Theme Prompt / Export**: Copyable system prompt + JSON schema + live Theme Studio in the playground so an AI can generate or tweak a complete theme in one shot.
- **Modes**: Automatic `light-dark()` system support (`color-scheme: light dark`) + explicit `data-theme="light" | "dark"` override + `data-density="compact" | "comfortable"` for dense dashboards.
- **Customization**: Every component exposes documented `--be-*` CSS custom properties and `::part(...)` selectors.

### 2. Core UI Primitives (P0 — 20 Top-Level Components + Sub-Elements)
All interactive components support both **uncontrolled** and **controlled** (Flux-friendly) modes.

- **Icons**:
  - `<be-icon>` (pluggable icon registry with tree-shakeable **Lucide** adapter, plus adapters for custom SVGs / Font Awesome / Phosphor)
- **App Shell & Navigation**:
  - `<be-app-shell>`, `<be-nav-group>`, `<be-nav-item>` (responsive dashboard layout with sticky topbar slot, collapsible left navigation rail supporting expanded + icon-only collapsed mode, section headings, active state, and trailing badge slots)
- **Form Controls** *(all form-associated via `ElementInternals` + `delegatesFocus: true`, passing inner focusable elements as `setValidity()` anchors for native `<form>` submission, reset, `<label for>` association, and constraint validation; controlled value updates preserve caret position)*:
  - `<be-button>` (variants, sizes, loading state, icon slots; `formAssociated = true` so `type="submit" | "reset"` works across Shadow DOM)
  - `<be-input>` (text, number, search, password with `password-toggle`, `mono` monospace styling, clearable, prefix/suffix slots, validation states)
  - `<be-textarea>` (auto-resize option, character counter, `mono` option)
  - `<be-select>` + `<be-option>` (keyboard-accessible single/multi-select with filterable option list, supporting both declarative `<be-option>` children and JS `options` property, plus multi-value `FormData` submission)
  - `<be-checkbox>` & `<be-switch>`
- **Overlays, Menus & Feedback** *(native `<dialog>`, Popover API, CSS Anchor Positioning with isolated lazy-loaded fallback)*:
  - `<be-dialog>` (modal with light-dismiss option, cancelable `be-request-close`, focus restoration, header/body/footer slots) + imperative **`confirmDialog()`** helper returning `Promise<boolean>` (optional `variant: 'danger'` and typed-confirmation input for high-risk destructive actions)
  - `<be-drawer>` (slide-over side panel for dashboard detail views & filters, with cancelable `be-request-close`)
  - `<be-popover>` & `<be-tooltip>` (trigger wrapper + floating surface in the same shadow tree for CSS `anchor-name`, with lazy `src/internal/anchor-fallback.ts` fallback for pre-Baseline 2026 browsers)
  - `<be-menu>`, `<be-menu-item>`, `<be-menu-divider>` (semantic ARIA `role="menu"` / `menuitem` action dropdown built on the same Popover + Anchor Positioning stack, with roving tabindex, icon/shortcut slots, and `variant="danger"` destructive items — distinct from form `<be-select>`)
  - `<be-toast>` (imperative `toast.show()` & declarative notification stack)
  - `<be-alert>` (persistent inline callout/banner: `info | success | warning | danger`, optional title, icon, action slot, and dismissible state)
- **Layout & Display**:
  - `<be-card>`, `<be-tabs>` (`<be-tab>`, `<be-tab-panel>`), `<be-badge>` (with `dot` and `pulse` boolean attributes for live health indicators, honoring `prefers-reduced-motion`), `<be-spinner>`, `<be-empty-state>`

### 3. The Killer `<be-data-table>` (P0)
- **Performance & Layout**: ARIA `role="grid"` + CSS Grid/Flex with virtualized rows via `@tanstack/lit-virtual` (smooth 60fps scrolling at 100,000+ rows using `translateY()`, fixed-height fast path with dynamic `measureElement` support when expandable sub-rows are open).
- **Live Telemetry & Master-Detail**:
  - Row interaction: `be-row-click` event + `activeRowId` property for active row highlighting in master-detail drawers and split panes.
  - Expandable sub-rows: `renderSubRow` (`string | HTMLElement | TemplateResult`) + controlled/uncontrolled `expandedRowIds` / `be-expand-change` for inline inspection of JSON payloads, SQL parameters, or trace metadata.
  - Streaming stability: keyed via stable `getRowId` so high-frequency data replacements or appends preserve scroll position, `activeRowId`, `expandedRowIds`, and row selection without layout flicker.
- **Columns**: Left/right sticky column pinning (dynamic cumulative `left`/`right` offsets + scroll-edge shadows), drag-to-resize columns, column visibility toggle popover, alignment (`align`), `numeric` (`tabular-nums`), and `mono` column helpers, plus custom cell renderers (`string | HTMLElement | TemplateResult`).
- **Sorting & Filtering**: Multi-column sorting, global quick-search toolbar, per-column filters (text, select/faceted, numeric/date range), and active filter chips.
- **Client & Server Modes**:
  - *Client mode*: Pass an array of data + column definitions; sorting, filtering, and pagination happen locally.
  - *Server mode*: Enable `manual-pagination`, `manual-sorting`, `manual-filtering`; table emits structured state-change events (`be-table-state-change`) and exposes distinct `loading`, `empty`, and `error` state slots.
- **Selection & Actions**: Row checkboxes, select-all (page or all), and a contextual bulk-action toolbar slot.
- **Export**: Built-in toolbar actions & imperative methods (`exportCsv()`, `exportExcel()`) supporting *current page*, *filtered dataset*, or *selected rows* (zero-dep RFC 4180 CSV + lazy-loaded `write-excel-file` `.xlsx`).
- **Accessibility**: Proper `role="grid"` / `rowgroup` / `row` / `columnheader` / `gridcell`, sticky headers, roving-tabindex keyboard navigation (Arrows, Home/End, PageUp/PageDown, Space, Enter), and screen-reader live announcements for sort/filter updates.

### 4. Developer & Observability Pack (`@brainendeavor/be-kit/observability`)
Tree-shakeable subpath barrel (plus per-component subpaths) with zero new heavy dependencies (`<be-log-viewer>` reuses `@tanstack/lit-virtual`).

- **P1 Primitives**:
  - `<be-copy-button>`: Compact icon button that copies text to the clipboard with built-in copied-state feedback and tooltip.
  - `<be-code-block>`: Monospace viewer for JSON, SQL, TOML, and plain text with optional line numbers, word-wrap toggle, built-in `<be-copy-button>`, and an optional pluggable syntax-highlighter hook `(code, language) => string | TemplateResult` (keeping core bundle weight near zero).
  - `<be-split-pane>`: Resizable horizontal/vertical split container (keyboard + pointer accessible, min/max bounds, collapsible panel) for SQL editors + results tables, config editors + validation panes, and master-detail views.
  - `<be-command-palette>` + `<be-kbd>`: Native `<dialog>`-based `Cmd+K` / `Ctrl+K` quick-switcher with grouped commands, fuzzy filtering, keyboard navigation, controlled open state, and `<be-kbd>` shortcut hints.
  - `<be-stat>`, `<be-progress>`, `<be-sparkline>`: Compact KPI metric tile (label, `tabular-nums` value, unit, delta/trend, status tone), determinate/indeterminate progress/saturation meter, and a tiny zero-dep inline SVG sparkline using `--be-chart-*` tokens.
  - `<be-log-viewer>`: Virtualized append-only log/event stream viewer with live auto-tail (auto-pauses when scrolled up, shows "Resume tail" pill), severity badge styling, search/filter hooks, and pause/clear toolbar slot.
- **P2 Primitive (Optional / Follow-on)**:
  - `<be-waterfall>`: Lightweight generic timeline/span bar component (rows with label, start offset, duration, depth, status tone, click-to-inspect event) for profiling and distributed trace waterfalls.

---

## Phased Delivery Roadmap

```mermaid
flowchart LR
    P1["Phase 1: Foundation & Theme Engine"] --> P2["Phase 2: Core Primitives (P0)"]
    P2 --> P3["Phase 3: Killer Data Table (P0)"]
    P3 --> P35["Phase 3.5: Dev & Observability Pack (P1/P2)"]
    P35 --> P4["Phase 4: Packaging & Multi-Framework Demos"]
```

### Phase 1: Project Scaffold, Theme Engine & Playground
- Initialize single-package `npm` + Vite + Strict TypeScript + Lit 3 structure (`@brainendeavor/be-kit`) with `src/`, `playground/`, and `examples/`.
- Establish shared internal primitives: controlled-state event helpers (`events.ts`), `defineElement()` registry helper, inline chrome SVG map, and accessibility utilities (`aria.ts` cross-shadow ARIA helpers, `roving-tabindex.ts` APG keyboard controller, `live-announcer.ts` throttled screen-reader announcer).
- Implement the semantic CSS token system (`@layer`-scoped `tokens.css`), `light-dark()` theming (`color-scheme`), density modes, `--be-font-mono` / `tabular-nums`, status tokens (`info`, `neutral`), `--be-chart-1..6`, and the **AI-ready JSON Theme Schema + OKLCH ramp / sRGB gamut clamping / WCAG 2.1 AA contrast generator**.
- Set up an interactive **Playground & Theme Studio** app (with live theme, brand color, chart palette preview, JSON import/export, and density switcher).
- Configure Vitest, Playwright + `@axe-core/playwright`, and Custom Elements Manifest generation.

### Phase 2: Core UI Primitives (P0)
- Build the 20 P0 core components (+ sub-elements) in small, tested batches:
  1. **Icons, App Shell & Display**: `icon`, `app-shell`/`nav-group`/`nav-item`, `card`, `badge` (`dot`/`pulse`), `alert`, `spinner`, `tabs`/`tab`/`tab-panel`, `empty-state`
  2. **Form Controls**: `button`, `input` (`password-toggle`/`mono`), `textarea`, `checkbox`, `switch`, `select`/`option`
  3. **Overlays, Menus & Feedback**: `dialog` + `confirmDialog()`, `drawer`, `popover`, `tooltip`, `menu`/`menu-item`/`menu-divider`, `toast`, plus lazy-loaded `src/internal/anchor-fallback.ts`
- Add interactive demos (including controlled Flux-style state toggles) and automated Vitest + Playwright + axe-core accessibility tests for every component.

### Phase 3: The Killer `<be-data-table>` (P0)
- Integrate `@tanstack/lit-table` + `@tanstack/lit-virtual` (or core + Lit `ReactiveController` if needed) into `<be-data-table>` using ARIA `role="grid"` + CSS Grid/Flex.
- Implement sorting, filtering, sticky pinned columns, drag-to-resize columns, column visibility menu, `align`/`numeric`/`mono` column helpers, roving-tabindex keyboard navigation, and row selection.
- Implement `be-row-click` + `activeRowId`, expandable sub-rows (`renderSubRow` + dynamic virtualizer measurement), and stable `getRowId` streaming updates.
- Implement server-side pagination/sorting/filtering mode with distinct `loading`, `empty`, and `error` state slots plus a mock async/streaming demo in the playground.
- Implement RFC 4180 CSV export (built-in) and `.xlsx` Excel export (lazy-loaded `write-excel-file`).
- Add a **100k-row stress test** and **live streaming updates** view in the playground to verify scroll fluidity, scroll preservation, and memory footprint.

### Phase 3.5: Developer & Observability Pack (P1 + P2)
- **P1**: Build and test `copy-button`, `code-block`, `split-pane`, `command-palette` + `kbd`, `stat` + `progress` + `sparkline`, and `log-viewer` (virtualized auto-tail stream).
- **P2**: Build and test `<be-waterfall>` timeline/span bar component.
- Expose all items via both per-component subpaths and the `@brainendeavor/be-kit/observability` subpath barrel.
- Add an **Observability Console Demo** view in the playground exercising `<be-app-shell>`, `<be-split-pane>`, `<be-data-table>`, `<be-log-viewer>`, `<be-code-block>`, and `<be-command-palette>` together.

### Phase 4: Packaging, Types & Distribution
- Configure dual entrypoints (class-only & auto-registering), tree-shakeable per-component ESM exports, `@brainendeavor/be-kit/observability` subpath, and an optional `MutationObserver` autoloader bundle for vanilla HTML pages.
- Generate Custom Elements Manifest (`custom-elements.json`) + HTML/React 19 JSX `IntrinsicElements` TypeScript declarations.
- Add minimal integration examples (Vanilla HTML + unidirectional Flux store dashboard, and React 19 usage) to verify zero-friction consumption.

---

## Verification Plan
- **Accessibility (WCAG 2.2 AA)**:
  - Automated `@axe-core/playwright` audit on every component (Core, Table, and Observability Pack) in both light and dark themes (0 critical/serious violations).
  - Playwright computed accessibility tree assertions (`toMatchAriaSnapshot`) verifying exposed roles, accessible names, and states across Shadow DOM.
  - Keyboard-only E2E journeys (Tab order, roving arrow keys, Escape dismiss, focus restoration, modal inertness) for `<be-tabs>`, `<be-menu>`, `<be-select>`, `<be-dialog>`, `<be-split-pane>`, `<be-command-palette>`, and `<be-data-table>`.
  - Media emulation checks (`forcedColors: 'active'`, `reducedMotion: 'reduce'`) and ≥ 24×24px hit-target checks in `compact` density.
- **Controlled-State Interop**: Playwright tests verifying cancelable `be-*` events (`preventDefault()`), unidirectional prop-driven updates, and caret preservation in `<be-input>`/`<be-textarea>` under a mock unidirectional Flux store.
- **Form Interop**: Playwright tests verifying `<be-button type="submit" | "reset">`, `<be-input>`, `<be-select>` (single & multi), `<be-checkbox>`, and `<be-switch>` participate natively in `<form>` `FormData`, `reportValidity()`, `<label for>`, and `reset()`.
- **Theme Engine**: Vitest unit tests verifying OKLCH ramp generation, sRGB gamut clamping, `--be-chart-1..6` generation, and WCAG 2.1/2.2 AA contrast validation (≥ 4.5:1 text and ≥ 3:1 non-text/chart) on custom/AI-generated theme JSON configs.
- **Data Table & Log Viewer**:
  - 100k-row virtualization scroll test verifying constant DOM node count (only visible + overscan rows rendered).
  - Live streaming update test verifying scroll position, `activeRowId`, `expandedRowIds`, and row selection remain stable across rapid data replacements/appends.
  - End-to-end tests for expandable sub-rows, multi-sort, column filtering, column resizing, left/right pinning, roving-tabindex keyboard nav, server-side mode state events, and valid CSV / `.xlsx` file downloads.
  - `<be-log-viewer>` test verifying auto-tail scrolling, auto-pause on upward scroll, and "Resume tail" restoration.
- **Bundle Size & Tree-Shaking**: Automated build check verifying that importing a single component (e.g., `<be-button>`) does not pull in `<be-data-table>`, `@brainendeavor/be-kit/observability`, Lucide icon sets, `anchor-fallback.ts`, or `write-excel-file`.
