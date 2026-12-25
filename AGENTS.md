# AGENTS.md — Contributing to `@brainendeavor/be-kit`

> For AI agents **using** `@brainendeavor/be-kit` in a consumer application, read [`docs/AI_GUIDE.md`](./docs/AI_GUIDE.md) or the generated `dist/llms.txt` / `dist/llms-full.txt`.

## Project Overview

`@brainendeavor/be-kit` is a framework-agnostic, standards-based Web Components UI suite (`be-*`) built with **Lit 3**, **Strict TypeScript**, **OKLCH + `light-dark()` theming**, and **WCAG 2.2 AA accessibility**.

## Key Directories

- `src/components/<name>/` — Component implementations (`be-<name>.ts`) and auto-registering `index.ts` entrypoints.
- `src/theme/` — OKLCH color math (`oklch.ts`), JSON schema (`schema.ts`), ramp & contrast compiler (`generator.ts`), DOM applier (`apply.ts`), and `@layer be-tokens` stylesheet (`tokens.css`).
- `src/observability/` — Barrel export for `@brainendeavor/be-kit/observability`.
- `src/internal/` — Shared utilities (`defineElement`, `emitEvent`, `emitCancelableEvent`, `CHROME_ICONS`, `RovingTabindexController`, `announce`, `anchor-fallback`).
- `scripts/` — Build post-processors (`generate-jsx-types.mjs`, `generate-ai-docs.mjs`, `check-bundle.mjs`).
- `playground/` — Interactive Playground & Theme Studio (`npm run dev`).
- `skills/` — Portable Agent Skills shipped with the package.
- `tests/unit/` — Vitest unit tests (`happy-dom`).
- `tests/e2e/` — Playwright E2E, ARIA snapshot, and `@axe-core/playwright` audits.

## Component Authoring Conventions

1. **Tag & Class Naming**: Class `BeFooBar extends LitElement` registers tag `be-foo-bar` via `defineElement('be-foo-bar', BeFooBar)` in `index.ts`.
2. **Typed Events**:
   - Dispatch all custom events with `emitEvent<DetailType>()` or `emitCancelableEvent<DetailType>()` from `src/internal/events.ts`.
   - Prefix every custom event with `be-*` (`bubbles: true, composed: true`).
   - Support controlled-state interop by making state-changing events cancelable (`preventDefault()`).
3. **JSDoc for Single-Source-of-Truth Artifacts**:
   - Every component class MUST document `@slot`, `@csspart`, `@cssprop` (for component-local `--be-*` vars), and `@fires {CustomEvent<DetailType>} be-event-name - Description.`.
   - These JSDoc tags feed `dist/custom-elements.json` → `dist/jsx.d.ts` → `dist/llms.txt` & `dist/llms-full.txt`.
4. **Styling & Tokens**:
   - Include `beBaseStyles` in `static override styles`.
   - Use `--be-*` semantic tokens from `src/theme/tokens.css`; never hardcode hex colors in component styles.
   - Maintain WCAG 2.2 AA contrast (≥ 4.5:1 text, ≥ 3:1 UI/charts) and ≥ 24×24px interactive hit targets (even in `data-density="compact"`).
5. **Exports**:
   - Add new component subpaths to `package.json` `"exports"`, `vite.config.ts`, `src/autoloader.ts`, and `src/index.ts` (or `src/observability/index.ts`).

## Dependency & Build-vs-Buy Policy

1. **Web Platform First**: Prefer native platform primitives (`<dialog>`, Popover API, CSS Anchor Positioning, `ElementInternals`, inline SVG, CSS `light-dark()` + OKLCH) over runtime libraries whenever the platform covers the core behavior.
2. **Headless-Core Outsourcing ("TanStack Rule")**: Adopt a focused, zero-DOM headless engine only when algorithmic or spec complexity is high (roughly > 1,500 LOC or non-trivial specs like data grids, virtualization, binary formats, or calendar math) AND the package is:
   - Permissively licensed (`MIT`, `BSD-2-Clause`, `BSD-3-Clause`, `ISC`, or `Apache-2.0`),
   - Framework-agnostic and tree-shakeable (passes `npm run check:bundle` budgets).
3. **No Styled UI Wrappers**: Do not adopt an opinionated styled component library (e.g., Light-DOM CSS kits or competing WC suites) as a runtime dependency—take clean-room design and ergonomic inspiration instead, re-implemented natively in `be-kit`'s `--be-*` token and Lit conventions.
4. **License & Attribution Hygiene**:
   - Every runtime/build dependency and font asset must be documented in `THIRD_PARTY_NOTICES.md`.
   - Avoid `GPL`, `AGPL`, `LGPL`, `CC-BY-NC`, and proprietary/source-available kits.
   - Never copy third-party code or CSS verbatim without preserving required license notices; credit closely modeled open-source inspirations in `THIRD_PARTY_NOTICES.md`.

## Commands & Verification

```bash
npm run build        # tsc + vite build + CEM + jsx.d.ts + llms.txt + llms-full.txt + theme.schema.json
npm run check:bundle # verify tree-shaking and gzipped size budgets
npm test             # Vitest unit tests
npm run test:e2e     # Playwright E2E + axe-core accessibility audits
npm run test:all     # full verification suite
```

Always run `npm run build && npm test` after modifying components, types, tokens, or generator scripts.

## Release & Changelog Policy

1. **Maintain `CHANGELOG.md` on every release**: Before tagging any `vX.Y.Z` release, add a dated section (`## [X.Y.Z] - YYYY-MM-DD`) at the top of `CHANGELOG.md` (Keep a Changelog format: `Added`, `Changed`, `Fixed`, `Removed`) summarizing all user-facing components, props, events, tokens, and fixes.
2. **Release checklist**:
   - Update `CHANGELOG.md` with the new version section.
   - Run `npm run test:all` (`build`, `check:bundle`, Vitest unit tests, and Playwright E2E + `axe-core` audits).
   - Bump version and create an annotated tag via `npm version <patch|minor|major> -m "chore: release v%s"`, then push with `git push origin main --follow-tags` (pushing `v*` triggers the npm OIDC Trusted Publishing workflow).
