import { defineConfig } from 'tsdown'

/**
 * Build the published host entry directly from `src/`. TypeScript performs the
 * separate no-emit checks; tsdown owns runtime and declaration output.
 */
export default defineConfig([{
  entry: {
    index: 'src/index.ts',
  },
  outDir: 'lib',
  format: ['esm'],
  platform: 'node',
  target: 'es2024',
  fixedExtension: false,
  dts: true,
  clean: true,
  deps: { dts: { neverBundle: true } },
  tsconfig: 'tsconfig.json',
}, {
  entry: { client: 'src/client/index.ts' },
  outDir: 'lib',
  format: ['cjs'],
  platform: 'neutral',
  target: 'es2024',
  fixedExtension: false,
  dts: false,
  clean: false,
  deps: { neverBundle: [/^react(?:\/|$)/, /^@deepseek-ai\//] },
  outputOptions: {
    entryFileNames: 'client.js',
    banner: 'window.__ModuleLoader__.load({ id: "@oh-my-dsh/auto-team", factory: (require) => { const module = { exports: {} }; const exports = module.exports;',
    footer: 'return module.exports; } });',
  },
  tsconfig: 'tsconfig.json',
}])
