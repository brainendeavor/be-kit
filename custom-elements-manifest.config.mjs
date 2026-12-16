function toKebabTag(className) {
  return className
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase();
}

const beKitTagNamePlugin = {
  name: 'be-kit-tag-name-plugin',
  packageLinkPhase({ customElementsManifest }) {
    for (const mod of customElementsManifest.modules ?? []) {
      for (const decl of mod.declarations ?? []) {
        if (
          decl.kind === 'class' &&
          decl.name?.startsWith('Be') &&
          decl.superclass?.name === 'LitElement' &&
          !decl.tagName
        ) {
          decl.customElement = true;
          decl.tagName = toKebabTag(decl.name);
        }
      }
    }
  },
};

export default {
  globs: ['src/**/*.ts'],
  exclude: ['src/**/*.test.ts', 'src/**/*.spec.ts'],
  outdir: 'dist',
  litelement: true,
  packagejson: false,
  plugins: [beKitTagNamePlugin],
};
