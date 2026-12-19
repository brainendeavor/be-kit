/**
 * `@brainendeavor/be-kit/autoloader`
 * Zero-config MutationObserver autoloader for vanilla HTML pages.
 * Dynamically imports only the `be-*` components actually present in the DOM.
 */

type Loader = () => Promise<unknown>;

const LOADERS: Record<string, Loader> = {
  'be-icon': () => import('./components/icon/index.js'),
  'be-app-shell': () => import('./components/app-shell/index.js'),
  'be-nav-group': () => import('./components/app-shell/index.js'),
  'be-nav-item': () => import('./components/app-shell/index.js'),
  'be-card': () => import('./components/card/index.js'),
  'be-badge': () => import('./components/badge/index.js'),
  'be-alert': () => import('./components/alert/index.js'),
  'be-spinner': () => import('./components/spinner/index.js'),
  'be-tabs': () => import('./components/tabs/index.js'),
  'be-tab': () => import('./components/tabs/index.js'),
  'be-tab-panel': () => import('./components/tabs/index.js'),
  'be-empty-state': () => import('./components/empty-state/index.js'),
  'be-button': () => import('./components/button/index.js'),
  'be-input': () => import('./components/input/index.js'),
  'be-textarea': () => import('./components/textarea/index.js'),
  'be-checkbox': () => import('./components/checkbox/index.js'),
  'be-switch': () => import('./components/switch/index.js'),
  'be-select': () => import('./components/select/index.js'),
  'be-option': () => import('./components/select/index.js'),
  'be-dialog': () => import('./components/dialog/index.js'),
  'be-drawer': () => import('./components/drawer/index.js'),
  'be-popover': () => import('./components/popover/index.js'),
  'be-tooltip': () => import('./components/tooltip/index.js'),
  'be-menu': () => import('./components/menu/index.js'),
  'be-menu-item': () => import('./components/menu/index.js'),
  'be-menu-divider': () => import('./components/menu/index.js'),
  'be-toast': () => import('./components/toast/index.js'),
  'be-notification-center': () => import('./components/notification-center/index.js'),
  'be-data-table': () => import('./components/data-table/index.js'),
  'be-data-bar': () => import('./components/data-bar/index.js'),
  'be-segmented-control': () => import('./components/segmented-control/index.js'),
  'be-segment': () => import('./components/segmented-control/index.js'),
  'be-accordion': () => import('./components/accordion/index.js'),
  'be-disclosure': () => import('./components/accordion/index.js'),
  'be-breadcrumbs': () => import('./components/breadcrumbs/index.js'),
  'be-breadcrumb-item': () => import('./components/breadcrumbs/index.js'),
  'be-slider': () => import('./components/slider/index.js'),
  'be-radio-group': () => import('./components/radio-group/index.js'),
  'be-radio': () => import('./components/radio-group/index.js'),
  'be-combobox': () => import('./components/combobox/index.js'),
  'be-stepper': () => import('./components/stepper/index.js'),
  'be-step': () => import('./components/stepper/index.js'),
  'be-file-upload': () => import('./components/file-upload/index.js'),
  'be-copy-button': () => import('./components/copy-button/index.js'),
  'be-code-block': () => import('./components/code-block/index.js'),
  'be-kbd': () => import('./components/kbd/index.js'),
  'be-split-pane': () => import('./components/split-pane/index.js'),
  'be-command-palette': () => import('./components/command-palette/index.js'),
  'be-stat': () => import('./components/stat/index.js'),
  'be-progress': () => import('./components/progress/index.js'),
  'be-sparkline': () => import('./components/sparkline/index.js'),
  'be-log-viewer': () => import('./components/log-viewer/index.js'),
  'be-waterfall': () => import('./components/waterfall/index.js'),
  'be-page-header': () => import('./components/page-header/index.js'),
  'be-kv-list': () => import('./components/kv-list/index.js'),
  'be-kv-item': () => import('./components/kv-list/index.js'),
  'be-resize-handle': () => import('./components/resize-handle/index.js'),
  'be-json-viewer': () => import('./components/json-viewer/index.js'),
  'be-frame': () => import('./components/frame/index.js'),
  'be-tile': () => import('./components/frame/index.js'),
  'be-flow': () => import('./components/flow/index.js'),
};

const pending = new Set<string>();

/** Loads a single `be-*` tag if known and not yet defined. */
export async function loadElement(tagName: string): Promise<void> {
  const tag = tagName.toLowerCase();
  if (!tag.startsWith('be-') || pending.has(tag)) return;
  if (typeof customElements !== 'undefined' && customElements.get(tag)) return;
  const loader = LOADERS[tag];
  if (!loader) return;

  pending.add(tag);
  try {
    await loader();
  } finally {
    pending.delete(tag);
  }
}

/** Scans a DOM subtree and lazily loads all discovered `be-*` elements. */
export async function discover(root: ParentNode = document): Promise<void> {
  const tags = new Set<string>();
  const elements = root.querySelectorAll('*');
  for (const el of elements) {
    const tag = el.tagName.toLowerCase();
    if (tag.startsWith('be-') && tag in LOADERS) {
      tags.add(tag);
    }
  }
  await Promise.all(Array.from(tags, (tag) => loadElement(tag)));
}

/**
 * Starts observing `root` for newly added `be-*` elements and auto-loads them.
 * Returns a cleanup function that disconnects the `MutationObserver`.
 */
export function startAutoloader(root: Node = document.documentElement): () => void {
  if (root instanceof Document || root instanceof Element || root instanceof DocumentFragment) {
    void discover(root);
  }

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node instanceof Element) {
          const tag = node.tagName.toLowerCase();
          if (tag.startsWith('be-')) {
            void loadElement(tag);
          }
          void discover(node);
        }
      }
    }
  });

  observer.observe(root, { childList: true, subtree: true });
  return () => observer.disconnect();
}

// Auto-start in browser environments when imported directly.
if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => startAutoloader(), { once: true });
  } else {
    startAutoloader();
  }
}
