# Changelog

All notable changes to `@brainendeavor/be-kit` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.11.0] - 2026-12-25

### Added
- **`<be-sparkline>` grid micro-visualization upgrades** (`@brainendeavor/be-kit/components/sparkline`, `@brainendeavor/be-kit/observability`):
  - Added `variant="line" | "bar" | "win-loss"` (`BeSparklineVariant`), `min` / `max` explicit y-axis domain bounds (for consistent scaling across `<be-data-table>` rows), `reference-value` dashed threshold/SLO baseline, `show-last-dot` final-sample marker, and reflected `inline` (`1em` baseline-aligned) mode for prose and dense table cells.
  - Exposed and documented CSS parts (`svg`, `area`, `line`, `bar`, `reference`, `last-dot`) and custom properties (`--be-sparkline-color`, `--be-sparkline-positive`, `--be-sparkline-negative`, `--be-sparkline-reference`), with unit tests in `tests/unit/sparkline.test.ts`.
- **Opt-in semantic HTML base stylesheet** (`@brainendeavor/be-kit/base.css`):
  - Added `src/theme/base.css` (built to `dist/base.css`), wrapped in `@layer be-base` so consumer stylesheets and utility frameworks override cleanly while giving Light-DOM prose (`h1`–`h6`, `p`, `a`, `code`, `pre`, `blockquote`, `hr`, `dl`, native `table`) cohesive `--be-*` token styling.
- **`"ink"` monochrome theme preset** (`@brainendeavor/be-kit/theme`, core barrel):
  - Added `THEME_PRESETS.ink` (`Ink Minimal`), a near-monochrome paper/ink preset with subtle radii and Geist typography, verified 100% WCAG 2.2 AA contrast compliant across light and dark modes, and wired into the Playground Theme Studio and landing page.

### Changed
- **Contributor guidelines**: Documented the **Dependency & Build-vs-Buy Policy** ("Web Platform First", "TanStack Rule" headless-core outsourcing, no styled UI wrappers, and license/attribution hygiene) in `AGENTS.md`.

## [1.10.1] - 2026-12-21

### Fixed
- **`<be-card>` grid/flex height fill** (`@brainendeavor/be-kit/components/card`, core barrel):
  - Added `height: 100%` to `.card` so `<be-card>` surfaces stretch evenly when placed inside CSS Grid or flex containers.
- **`<be-tabs>` tablist scrollbar bleed** (`@brainendeavor/be-kit/components/tabs`, core barrel):
  - Replaced `.tablist` bottom border with `box-shadow: inset 0 -1px 0 var(--be-border-subtle)`, removed `<be-tab>`'s `-1px` bottom margin bleed, and set `overflow-y: hidden` + hidden horizontal scrollbar chrome on `.tabs-track` so scrollbars no longer appear under the tab bar.

### Changed
- **Website & Playground**:
  - Tracked the published npm version dynamically on the landing page via build-time `package.json` injection plus a background client-side `registry.npmjs.org` check.
  - Made all "Why `be-kit`?" feature cards equal height (`grid-auto-rows: 1fr`), added MDN links for `OKLCH` and `WCAG 2.2 AA`, removed `llms.txt` / `llms-full.txt` from the top bar, and removed the `Density` selector from the landing page header (retaining it in the Playground).
  - Updated the GitHub Pages workflow (`.github/workflows/deploy-playground.yml`) to redeploy on `v*` release tags as well as pushes to `main`.

## [1.10.0] - 2026-12-21

### Added
- **`<be-json-viewer fill>` viewport-locked scrolling mode** (`@brainendeavor/be-kit/components/json-viewer`, `@brainendeavor/be-kit/observability`, core barrel):
  - Added reflected `fill` boolean attribute that expands `<be-json-viewer>` to fill its parent flex/grid container height so scrolling stays contained inside `.body` (`flex: 1 1 0; min-height: 0; max-height: none; overflow: auto`) while keeping chrome bars non-shrinking and preserving `--be-json-max-height` when `fill` is unset.
- **`<be-tabs>` trailing `actions` slot** (`@brainendeavor/be-kit/components/tabs`, core barrel):
  - Added optional right-aligned `<slot name="actions">` (`part="actions"`) inside the bottom-bordered `.tablist` bar so secondary controls (dropdowns, filter buttons) share a continuous tablist divider.
  - Isolated `role="tablist"` onto the inner `.tabs-track` wrapping `<slot name="tab">` for `axe-core` `aria-required-children` compliance, added a `shouldHandleKeyDown` guard to `RovingTabindexController` so keyboard input in `slot="actions"` never triggers roving tabindex or `be-tab-change`, and omitted dangling `aria-controls` in filter-only mode without `<be-tab-panel>` children.

### Fixed
- **Reliable clipboard copy on non-HTTPS (HTTP) origins** (`<be-copy-button>`, `<be-kv-item>`, `<be-json-viewer>`):
  - Added shared `copyTextToClipboard()` utility (`src/internal/clipboard.ts`) that uses `navigator.clipboard.writeText()` in secure contexts and falls back to an off-screen `readOnly` `<textarea>` + `document.execCommand('copy')` on plain HTTP origins or when Clipboard API rejects.
  - Gated copied visual state, `be-copy` event emission, and screen-reader announcements on actual copy success across all clipboard call sites, with unit tests in `tests/unit/clipboard.test.ts`.

## [1.9.0] - 2026-12-21

### Added
- **`<be-stat>` horizontal layout & semantic CSS parts** (`@brainendeavor/be-kit/stat`, `@brainendeavor/be-kit/observability`, core barrel):
  - Added reflected `layout` attribute (`BeStatLayout = 'stacked' | 'horizontal'`, default `'stacked'`) supporting compact single-row KPI strips alongside the default two-row KPI tile.
  - Exposed and documented `part="label"`, `part="value"`, `part="unit"`, and `part="delta"` (in addition to `part="base"`) and exported `BeStatLayout`.
  - Added a horizontal `<be-stat>` showcase to the Playground and unit tests in `tests/unit/stat.test.ts`.

## [1.8.0] - 2026-12-19

### Added
- **Decoupled open-source font presets & attribution registry** (`@brainendeavor/be-kit/theme` & core barrel):
  - Added `BE_FONT_FAMILIES` covering 15 curated **SIL OFL-1.1** typefaces (`Geist`, `Geist Mono`, `IBM Plex Sans/Mono`, `Atkinson Hyperlegible Next/Mono`, `Red Hat Text/Mono`, `Space Grotesk`, `Fira Code`, `Source Sans 3`, `Source Code Pro`, `Inter`, `JetBrains Mono`, and `Intel One Mono`), each with CSS fallback stacks (compatible with both standard and `@fontsource-variable/*` names), license, copyright, author, homepage, Fontsource package, and Google Fonts metadata.
  - Added 9 decoupled `FONT_PRESETS` (`geist`, `ibm-plex`, `atkinson`, `red-hat`, `hud`, `source`, `inter`, `mono`, `system`) and `FONT_PRESET_IDS` / `DEFAULT_FONT_PRESET_ID`.
  - Added optional `fontPreset?: BeFontPresetId` to `BeThemeSpec`, `validateThemeSpec()`, and `THEME_JSON_SCHEMA`, allowing any color theme to be freely combined with any typeface pairing (with explicit `fonts.{sans,mono}` overrides taking highest precedence).
  - Exported `resolveThemeFonts()`, `getThemeFontAttributions()`, `getThemeFontStylesheetUrl()`, and opt-in `loadThemeFonts()` (never invoked automatically by `applyTheme()` so the library stays offline-safe and zero-bloat).
- **Playground self-hosted typography & attribution UI**:
  - Bundled all 15 open-source fonts locally in the Playground via `@fontsource` `devDependencies` (zero third-party CDN calls).
  - Added decoupled **Font** selectors in the Playground header and Theme Studio plus a live **Typography & Licenses** attribution readout.
- **Font license attributions**: Added a `## Typography & Fonts` section to `THIRD_PARTY_NOTICES.md` with full copyright, SIL OFL-1.1 notices, and upstream links, and documented `fontPreset` / `@fontsource` / `getThemeFontAttributions()` in `docs/AI_GUIDE.md`.

### Changed
- **Default & theme-correlated typography**:
  - Updated default `--be-font-sans` / `--be-font-mono` tokens (`src/theme/tokens.css`) and `DEFAULT_THEME_SPEC` to **Geist + Geist Mono** (`fontPreset: 'geist'`), keeping `Inter + JetBrains Mono` available as `fontPreset: 'inter'`.
  - Assigned curated default `fontPreset` pairings to each built-in theme preset (`cobalt` → `geist`, `emerald` → `ibm-plex`, `amber` → `atkinson`, `violet` → `red-hat`, `spectra` → `hud`, `crimson` → `source`), all overridable independently.

## [1.7.0] - 2026-12-18

### Added
- **Inline metric bar `<be-data-bar>`** (`@brainendeavor/be-kit/components/data-bar`, core barrel & autoloader): compact proportional bar (`variant="inline" | "fill"`) with tabular value readout, `min`/`max`/`value`/`label`/`tone`/`align`, and accessible `role="meter"` semantics for timing, latency, and score cells.
- **`<be-data-table>` cell visualization, deferred sort, pagination & reordering upgrades**:
  - Widened `BeCellValue` to accept `Node` (including `SVGElement` and `DocumentFragment`) and `SVGTemplateResult`, improved `.td` flex layout for mixed SVG/sparkline/text cells, and added lazily computed `columnStats` (`{ min, max, sum, count }`) to `BeCellContext`.
  - **Deferred sort-on-update**: `defer-sort-on-update` (`deferSortOnUpdate`), `auto-flush-sort-on-navigate`, `pendingSortCount`, `pendingSortRowIds`, `applySort()`, `data-sort-stale="true"` row attribute, sorted-header stale indicator dot, toolbar **"Re-sort (N updated)"** button + `sort-stale` slot, `R` keyboard shortcut, and `be-sort-stale-change` / `be-sort-applied` events.
  - Exposed public controlled `sorting` property and custom `BeTableColumn.headerCell` renderer.
  - Guarded `be-row-click` against clicks originating inside interactive descendants (`button`, `a`, `input`, `select`, `textarea`, `label`, `[data-no-row-click]`).
  - Enhanced pagination footer with `pageSizeOptions` rows-per-page selector, First/Last page buttons, and interactive page-number jumper.
  - **Row reordering**: `reorderable` mode with pinned drag-handle column, HTML5 drag-and-drop, keyboard `Alt+ArrowUp`/`Alt+ArrowDown`, cancelable `be-row-reorder` event, and `dirtyRowIds` (`data-dirty="true"`) row highlighting.
- **Layout, overlay & navigation upgrades**:
  - `<be-app-shell hide-sidebar>`: single-column topbar + main layout for top-navigation consoles.
  - `<be-popover trigger="hover">`: hover trigger with configurable `hover-delay`, `close-delay` grace period, and click-to-pin behavior.
  - `<be-dialog size="sm | md | lg | xl | full" maximizable maximized>`: width presets, maximize/restore header control, and cancelable `be-maximize-change`.
- **Navigation, disclosure & form primitives** (all exported via `@brainendeavor/be-kit/components/<name>`, core barrel, and autoloader):
  - `<be-segmented-control>` & `<be-segment>`: pill/segment radiogroup with optional `count` badges and arrow-key navigation.
  - `<be-accordion>` & `<be-disclosure>`: accessible collapsible panels with `multiple`, `expandAll()`, `collapseAll()`, and cancelable `be-toggle`.
  - `<be-breadcrumbs>` & `<be-breadcrumb-item>`: semantic `<nav aria-label="Breadcrumb">` trail with `aria-current="page"`.
  - `<be-slider>`: calibrated range input with live tabular readout, `unit`, `tone`, `be-input`, and cancelable `be-change`.
  - `<be-radio-group>` & `<be-radio>`: standard and `variant="card"` radio groups with roving keyboard navigation.
  - `<be-combobox>`: searchable single- and multi-select combobox with removable chips and Backspace removal.
  - `<be-stepper>` & `<be-step>`: multi-step wizard progress bar with `linear` guard and cancelable `be-step-change`.
  - `<be-file-upload>`: drag-and-drop file dropzone + native picker with `max-size` validation and removable file list.

### Changed
- Compacted component subpath formatting in `dist/llms.txt` (`./components/<name>`) so the generated AI index stays under 16 KB across all 61 custom elements.

## [1.6.0] - 2026-12-18

### Added
- **Nested container primitives `<be-frame>` & `<be-tile>`** (`@brainendeavor/be-kit/components/frame`, `@brainendeavor/be-kit/observability`, autoloader):
  - `<be-frame>`: zero-shadow, depth-aware nested container with automatic alternating surface depth (`data-depth="even" | "odd"`), 3px semantic status rail (`tone`), `kind` eyebrow, `layout` (`stack` | `grid` | `inline`), `collapsible` / `open` (cancelable `be-toggle`), recursive `expandAll()` / `collapseAll()` + opt-in `cascade-controls` header buttons, `interactive` header selection (`be-select`), and click-isolated `meta` & `actions` slots.
  - `<be-tile>`: compact leaf resource tile for containers and worker instances with status dot, `label`, `subtitle`, `metric`, `tone`, `interactive` / `active` (`be-select`), and click-isolated `actions` slot.
- **Data-driven flow diagram `<be-flow>`** (`@brainendeavor/be-kit/components/flow`, `@brainendeavor/be-kit/observability`, autoloader):
  - Driven reactively by structured `.nodes` and `.edges` arrays (`direction="LR" | "TB"`), with a zero-dependency Sugiyama-lite layered DAG layout engine (`computeLayeredLayout` with automatic DFS cycle-breaking and barycenter crossing reduction), hybrid accessible HTML nodes over smooth SVG cubic Bezier edges, animated/toned edges, `active-node-id`, `be-node-select` / `be-edge-select` events, and a pluggable `layoutEngine` hook.

### Changed
- **Redesigned `<be-json-viewer>` toolbar (Option 1B)**: replaced flat mode/action buttons with a segmented `Tree | Raw` mode switcher (`::part(mode-switch)`) on the left and `Copy` on the right, moving `Expand all` · `Collapse all` into a dedicated tree-scoped inline strip (`::part(tree-actions)`) inside `[part="tree"]`.

## [1.5.0] - 2026-12-18

### Added
- **`<be-resize-handle>`** (`@brainendeavor/be-kit/components/resize-handle`, core barrel & autoloader): standalone, WCAG 2.2 AA accessible `role="separator"` boundary slider bar for dynamically resizing flex/grid siblings (`target="previous" | "next" | "parent" | <selector>`) or CSS custom properties (`css-var`), with `orientation` (`vertical` | `horizontal`), `min`/`max`/`step`/`default-size`, `disabled`, pointer capture, keyboard controls (`Arrow*`, `Shift+Arrow*`, `Home`, `End`, `Enter`/double-click reset), and `be-resize-start`, cancelable `be-resize`, and `be-resize-end` events.
- **Opt-in boundary resizing on `<be-app-shell>` and `<be-drawer>`**:
  - `<be-app-shell resizable-sidebar>` (`sidebar-min`, `sidebar-max`, cancelable `be-sidebar-resize`, `::part(sidebar-resizer)`).
  - `<be-drawer resizable>` (`min-width`, `max-width`, cancelable `be-resize`, `::part(resizer)`).
- **`<be-json-viewer>`** (`@brainendeavor/be-kit/components/json-viewer`, `@brainendeavor/be-kit/observability`, autoloader): interactive collapsible JSON tree and syntax-highlighted raw viewer with Expand/Collapse All, click-to-copy `jq` paths, zero-dependency built-in `jq`-lite query/filter engine (`evaluateJqLite`), and a pluggable `queryEngine` hook for `jq-web`, `jsonata`, or `jmespath`.
- **Built-in JSON pretty-printing & OKLCH syntax highlighting on `<be-code-block>`**: automatic WCAG 2.2 AA highlighting when `language="json"` (overridable via `--be-json-*` tokens or `.highlighter`) plus a `pretty` attribute.
- **`<be-data-table>` styling primitives & selection polish**:
  - Virtualization-safe `striped` zebra striping (`data-odd`), `gridlines` (`both` | `horizontal` | `none`), host-level `compact`, `getRowTone`, `BeTableColumn.cellTone`, and `::part(cell)`.
  - Indeterminate select-all header checkbox, Shift+Click range selection, `toolbar-start` / `toolbar-end` slots, and double-click column resizer width reset.
- **`CHANGELOG.md`** and documented release changelog policy in `AGENTS.md`.

## [1.4.0] - 2026-12-17

### Added
- **Collapsible accordion `<be-nav-group>`**: reflected `collapsible` and `open` properties, accessible `<button part="trigger" aria-expanded>` with rotating chevron and `grid-template-rows` collapse animation, cancelable `be-toggle` event, `heading-end` slot, and `::part(heading | trigger | items)`.
- **`<be-data-table>` full-height & console ergonomics**:
  - Reflected `fill` mode for natural flex viewport sizing without `ResizeObserver` hacks.
  - Flexible `grow` / `flex` column weights respecting `minWidth` and user drag-resizing.
  - Stronger active row selection (`inset 3px 0 0 var(--be-accent-primary)`, `aria-current="true"`, `data-selected`).
  - Automatic virtualizer `rowHeight` sync with `--be-table-row-height` under `[data-density="compact"]` (32px vs 40px).
  - Exposed `::part(toolbar | viewport | header | row)`.
- **Viewport-locked `<be-app-shell main-fill>` & thin scrollbars**: `main-fill` attribute, `--be-main-padding` CSS property, and theme-aware `scrollbar-width: thin` styling in `beBaseStyles` and `tokens.css`.
- **Observability console primitives**: `<be-page-header>` (`@brainendeavor/be-kit/components/page-header`) and `<be-kv-list>` / `<be-kv-item>` (`@brainendeavor/be-kit/components/kv-list`), also exported from `@brainendeavor/be-kit/observability`.

## [1.3.4] - 2026-12-17

### Fixed
- Added `prepare` build script, tightened `package.json` `sideEffects`, and added bundle export verification in `scripts/check-bundle.mjs`.

## [1.3.3] - 2026-12-16

### Added
- Added GitHub Actions npm OIDC Trusted Publishing workflow triggered on `v*` version tags.

### Fixed
- Improved mobile playground layout using `<be-drawer>` and unified cut-corner border rendering.

## [1.3.2] - 2026-12-16

### Added
- Overview landing page for the Playground & Theme Studio.

### Fixed
- Preserved custom element registration `sideEffects` during tree-shaking, eliminated initial theme FOUC, and upgraded GitHub Actions to Node 24 LTS.

## [1.3.1] - 2026-12-16

### Changed
- Split the interactive Playground into **Component Showcase** and **Theme Studio** views, updated framework examples and docs, and added cut-radius & theme preset test coverage.

## [1.3.0] - 2026-12-16

### Added
- 6 built-in WCAG 2.2 AA theme presets (`THEME_PRESETS`), angular cut-corner radius tokens (`cut-sm`, `cut`, `cut-lg`, `cut-xl`), zero-dependency CLI (`npx @brainendeavor/be-kit docs | theme | init-ai`), AI prompt cookbook, framework integration examples, and GitHub Pages custom domain (`CNAME`).

## [1.2.0] - 2026-12-16

### Added
- Single-source-of-truth AI agent artifacts (`dist/llms.txt`, `dist/llms-full.txt`, `dist/AGENTS.md`, `dist/theme.schema.json`), portable Agent Skills (`skills/be-kit`, `skills/be-kit-theming`), and strict auto-generated React 19 JSX types (`dist/jsx.d.ts`) from Custom Elements Manifest.

## [1.1.0] - 2026-12-16

### Added
- `<be-notification-center>` with shared reactive `notifications` inbox store (drawer and popover modes) and GitHub Pages playground deployment workflow.

### Fixed
- Resolved light/dark `color-scheme` cascade when forcing themes via `data-theme`.

## [1.0.1] - 2026-12-16

### Changed
- Added public npm package metadata (`publishConfig`, repository, homepage, keywords) and replaced demo token placeholders.

## [1.0.0] - 2026-12-16

### Added
- Production package exports, zero-config `MutationObserver` autoloader (`@brainendeavor/be-kit/autoloader`), React 19 JSX typings (`@brainendeavor/be-kit/jsx`), framework examples, MIT `LICENSE`, and `THIRD_PARTY_NOTICES.md`.

## [0.5.0] - 2026-12-16

### Added
- Developer & Observability Pack (`@brainendeavor/be-kit/observability`): `<be-copy-button>`, `<be-code-block>`, `<be-kbd>`, `<be-split-pane>`, `<be-command-palette>`, `<be-stat>`, `<be-progress>`, `<be-sparkline>`, `<be-log-viewer>`, and `<be-waterfall>`.

## [0.4.0] - 2026-12-16

### Added
- `<be-data-table>` powered by `@tanstack/table-core` + `@tanstack/virtual-core` with 100k+ row virtualization, sticky left/right pinning, drag-to-resize columns, multi-column sorting, global & per-column filtering, expandable sub-rows, streaming scroll stability, client/server modes, row selection, and CSV / lazy `.xlsx` export.

## [0.3.0] - 2026-12-16

### Added
- Overlays, Menus & Feedback components: `<be-dialog>` (plus `confirmDialog()`), `<be-drawer>`, `<be-popover>`, `<be-tooltip>`, `<be-menu>` / `<be-menu-item>` / `<be-menu-divider>`, `<be-toast>` (plus `toast.show()`), and lazy CSS Anchor Positioning fallback.

## [0.2.0] - 2026-12-16

### Added
- `ElementInternals` form controls: `<be-button>`, `<be-input>`, `<be-textarea>`, `<be-checkbox>`, `<be-switch>`, and `<be-select>` / `<be-option>`.

## [0.1.0] - 2026-12-16

### Added
- `README.md`, core layout & display components (`<be-icon>`, `<be-app-shell>`, `<be-nav-group>`, `<be-nav-item>`, `<be-card>`, `<be-badge>`, `<be-alert>`, `<be-spinner>`, `<be-tabs>`, `<be-tab>`, `<be-tab-panel>`, `<be-empty-state>`), OKLCH + `light-dark()` theme compiler (`@brainendeavor/be-kit/theme`), accessibility primitives, and Theme Studio scaffold.
