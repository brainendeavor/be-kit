import { CHROME_ICONS, type ChromeIconName } from '../../internal/icons-chrome.js';

export type IconResolver = (name: string) => string | Promise<string | null> | null;

export interface IconLibrary {
  name: string;
  resolver: IconResolver;
}

const directIcons = new Map<string, string>();
const libraries = new Map<string, IconLibrary>();
let defaultLibraryName = 'default';

/**
 * Registers a single named SVG icon string (full `<svg>...</svg>` or inner path
 * markup for a 24x24 stroke-based icon).
 */
export function registerIcon(name: string, svg: string): void {
  directIcons.set(name, svg);
}

/**
 * Registers a pluggable icon library (e.g., Lucide, Phosphor, Font Awesome, or
 * a custom SVG sprite/URL resolver).
 */
export function registerIconLibrary(
  name: string,
  resolver: IconResolver,
  options: { setAsDefault?: boolean } = {},
): void {
  libraries.set(name, { name, resolver });
  if (options.setAsDefault) {
    defaultLibraryName = name;
  }
}

/** Removes a registered icon or library (primarily useful in tests). */
export function unregisterIcon(name: string): void {
  directIcons.delete(name);
}

export function clearIconRegistry(): void {
  directIcons.clear();
  libraries.clear();
  defaultLibraryName = 'default';
}

function wrapInnerPaths(inner: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}

/**
 * Resolves an icon by name and optional library. Falls back to built-in inline
 * chrome icons so core components work out of the box with zero setup.
 */
export async function resolveIconSvg(
  name: string,
  library?: string,
): Promise<string | null> {
  if (!name) return null;

  // 1. Direct registered icons take priority when using default library.
  if (!library && directIcons.has(name)) {
    const raw = directIcons.get(name)!;
    return raw.trim().startsWith('<svg') ? raw : wrapInnerPaths(raw);
  }

  // 2. Named or default registered icon library.
  const libKey = library ?? defaultLibraryName;
  const lib = libraries.get(libKey);
  if (lib) {
    const resolved = await lib.resolver(name);
    if (resolved) {
      return resolved.trim().startsWith('<svg') ? resolved : wrapInnerPaths(resolved);
    }
  }

  // 3. Built-in inline chrome SVGs (zero network / zero FOUC).
  if (name in CHROME_ICONS) {
    return wrapInnerPaths(CHROME_ICONS[name as ChromeIconName]);
  }

  return null;
}

/**
 * Tree-shakeable Lucide icon adapter. Pass imported Lucide icon definitions
 * (SVG strings or `[tag, attrs][]` icon nodes from `lucide`) to register only
 * the icons your app uses — never bundling all 1,500+ icons by default.
 */
export type LucideIconNode = ReadonlyArray<readonly [string, Record<string, string | number>]>;

export function lucideNodeToSvg(node: LucideIconNode): string {
  const children = node
    .map(([tag, attrs]) => {
      const serialized = Object.entries(attrs)
        .map(([k, v]) => `${k}="${String(v).replace(/"/g, '&quot;')}"`)
        .join(' ');
      return `<${tag} ${serialized}/>`;
    })
    .join('');
  return wrapInnerPaths(children);
}

export function registerLucideIcons(
  icons: Record<string, string | LucideIconNode>,
  libraryName = 'lucide',
  options: { setAsDefault?: boolean } = { setAsDefault: true },
): void {
  const map = new Map<string, string>();
  for (const [key, value] of Object.entries(icons)) {
    // Normalize PascalCase ("ChevronDown") or kebab-case ("chevron-down")
    const kebab = key
      .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
      .replace(/_/g, '-')
      .toLowerCase();
    const svg = typeof value === 'string' ? value : lucideNodeToSvg(value);
    map.set(key, svg);
    map.set(kebab, svg);
  }

  const existing = libraries.get(libraryName);
  registerIconLibrary(
    libraryName,
    (name) => map.get(name) ?? existing?.resolver(name) ?? null,
    options,
  );
}
