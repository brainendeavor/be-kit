# AI Prompt Cookbook for `@brainendeavor/be-kit`

Copy and paste these prompts into Antigravity, Claude Code, Cursor, Codex, or any AI coding agent to get accurate, idiomatic `be-kit` code on the first pass.

> **Tip**: All prompts point your agent at `node_modules/@brainendeavor/be-kit/dist/llms.txt` (or `https://be-kit.brainendeavor.com/llms.txt`) so it uses exact tag names, typed `be-*` events, and `--be-*` tokens instead of guessing.

---

## 1. Integrate `be-kit` Into an Existing App

```text
Integrate @brainendeavor/be-kit into this project.
First, read node_modules/@brainendeavor/be-kit/dist/llms.txt and dist/AGENTS.md (or https://be-kit.brainendeavor.com/llms.txt).

Requirements:
1. Install @brainendeavor/be-kit and import @brainendeavor/be-kit/tokens.css once at the app entry point.
2. Use tree-shakeable per-component subpath imports (e.g. @brainendeavor/be-kit/components/button).
3. If this is React 19 + TypeScript, add `import '@brainendeavor/be-kit/jsx';`.
   If this is Vue 3, configure `isCustomElement: (tag) => tag.startsWith('be-')` in Vite/Vue compiler options.
4. Set up a light/dark/system theme toggle using setThemeMode() and a density toggle using setThemeDensity().
```

---

## 2. Scaffold an Observability / Admin Dashboard

```text
Build a service observability dashboard using @brainendeavor/be-kit.
Read node_modules/@brainendeavor/be-kit/dist/llms-full.txt for exact attributes, JS properties, and be-* events before writing code.

Include:
- <be-app-shell> with collapsible sidebar (<be-nav-group>, <be-nav-item>) and <be-notification-center> in the topbar
- KPI strip using <be-stat> + <be-sparkline>
- Virtualized <be-data-table> with sticky ID column, numeric P99 latency column, search, multi-sort, row selection, and CSV export
- A detail <be-drawer> that opens on `be-row-click` showing a <be-waterfall> trace and <be-log-viewer> stream
- Destructive action confirmation via confirmDialog() and feedback via toast.show()

Pass all arrays/objects as JS properties (never HTML string attributes) and style only with --be-* tokens or ::part().
```

---

## 3. Generate & Contrast-Audit a Custom Brand Theme

```text
Create a custom @brainendeavor/be-kit theme for our brand.
Read node_modules/@brainendeavor/be-kit/dist/theme.schema.json (or https://be-kit.brainendeavor.com/theme.schema.json) and skills/be-kit-theming/SKILL.md.

Brand brief:
- Brand accent hex: #0ea5e9
- Tone: Crisp technical console, cool neutral tint, compact density, subtle corners (radius: "sm")
- Support both light and dark modes

Steps:
1. Write `be-theme.json` referencing the theme JSON Schema.
2. Validate and audit WCAG 2.2 AA contrast with `npx @brainendeavor/be-kit theme validate be-theme.json`.
3. Compile static zero-FOUC CSS with `npx @brainendeavor/be-kit theme build be-theme.json --out src/styles/be-theme.css` and import it right after `@brainendeavor/be-kit/tokens.css`.
```

---

## 4. Migrate an Existing Table / Form to Controlled `be-kit`

```text
Refactor this component to use @brainendeavor/be-kit (<be-data-table>, <be-input>, <be-select>, <be-switch>, <be-button>).
Check exact event payload types in node_modules/@brainendeavor/be-kit/dist/llms-full.txt.

Rules:
- Keep state controlled by our existing store/state hooks: call e.preventDefault() on cancelable be-* events where appropriate.
- Do not pierce Shadow DOM with CSS selectors; use --be-* tokens and ::part() if custom styling is needed.
- Register any non-chrome icons explicitly via registerIcon() or registerIconLibrary().
```
