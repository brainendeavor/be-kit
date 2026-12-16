---
name: be-kit
description: Build and integrate UIs, dashboards, data tables, and observability consoles using @brainendeavor/be-kit Web Components (be-*). Use when installing, importing, wiring events, handling controlled state, or styling be-kit components in Vanilla HTML, React 19, Vue 3, or Svelte 5.
---

# `@brainendeavor/be-kit` Integration & UI Skill

## Workflow

1. **Discover exact component APIs before writing code**:
   - Read `node_modules/@brainendeavor/be-kit/dist/llms.txt` for the compact component index.
   - Read `node_modules/@brainendeavor/be-kit/dist/llms-full.txt` (or search it for `<be-tag-name>`) for exact attributes, JS properties, `be-*` event payload types, slots, `::part()` names, and `--be-*` CSS custom properties.
   - Do **not** guess attribute or event names.

2. **Load tokens and components cleanly**:
   - Always import `@brainendeavor/be-kit/tokens.css` once at the app entry point.
   - Prefer tree-shakeable subpath imports (`@brainendeavor/be-kit/components/<name>`, `@brainendeavor/be-kit/observability`) in bundler apps, or `@brainendeavor/be-kit/autoloader` in vanilla HTML.
   - In React 19 TypeScript projects, include `import '@brainendeavor/be-kit/jsx';` so JSX gets strict types for all `be-*` props and `onbe-*` events.
   - In Vue 3 projects, configure `compilerOptions.isCustomElement = (tag) => tag.startsWith('be-')`.

3. **Bind properties and events correctly**:
   - Pass arrays/objects/functions (`columns`, `data`, `commands`, `entries`, `spans`, `items`, `values`, `options`, `getRowId`, `renderSubRow`) as **JS properties**, never stringified HTML attributes.
   - Listen to `be-*` events (`onbe-*` in React 19/Svelte 5, `@be-*` in Vue 3, `addEventListener('be-*', ...)` in vanilla JS).
   - For controlled state (React/Flux/Redux), call `e.preventDefault()` on cancelable `be-*` events and drive state from props.

4. **Style & theme without piercing Shadow DOM**:
   - Never write selectors targeting internal Shadow DOM classes.
   - Customize via `--be-*` CSS custom properties (tokens live in `@layer be-tokens`), component-local tokens (`--be-table-height`, `--be-log-height`, `--be-drawer-width`, `--be-code-max-height`, `--be-icon-size`), or `::part(...)` selectors.
   - Use `data-theme="light|dark"` and `data-density="comfortable|compact"` (or `setThemeMode()` / `setThemeDensity()`).

5. **Use built-in helpers & register non-chrome icons**:
   - Use `confirmDialog()` from `@brainendeavor/be-kit/components/dialog` and `toast.show()` from `@brainendeavor/be-kit/components/toast`.
   - Built-in chrome icons work automatically; register custom/Lucide icons with `registerIcon()` or `registerIconLibrary()` from `@brainendeavor/be-kit/components/icon`.

## Component Selection Quick Map

- **Layout**: `<be-app-shell>`, `<be-nav-group>`, `<be-nav-item>`, `<be-card>`, `<be-split-pane>`, `<be-tabs>` / `<be-tab>` / `<be-tab-panel>`
- **Forms**: `<be-button>`, `<be-input>`, `<be-textarea>`, `<be-checkbox>`, `<be-switch>`, `<be-select>` / `<be-option>`
- **Overlays & Feedback**: `<be-dialog>` + `confirmDialog()`, `<be-drawer>`, `<be-popover>`, `<be-tooltip>`, `<be-menu>` / `<be-menu-item>`, `<be-toast>` + `toast.show()`, `<be-notification-center>`, `<be-alert>`, `<be-empty-state>`, `<be-spinner>`
- **Data & Observability**: `<be-data-table>`, `<be-stat>`, `<be-sparkline>`, `<be-progress>`, `<be-badge>`, `<be-log-viewer>`, `<be-waterfall>`, `<be-code-block>`, `<be-copy-button>`, `<be-kbd>`, `<be-command-palette>`
