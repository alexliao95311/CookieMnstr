import { defineConfig } from 'vite'

// The MV3 background service worker must be a plain, self-contained script
// (no ES module import/export), so it is built as its own IIFE bundle into
// the same dist/ directory used by the popup/side-panel build. IIFE output
// does not support code-splitting, so each MV3 entry gets its own config
// with a single input (see vite.content.config.ts for the content script).
export default defineConfig({
  build: {
    emptyOutDir: false,
    rollupOptions: {
      input: {
        background: 'src/background/serviceWorker.ts',
      },
      output: {
        format: 'iife',
        entryFileNames: '[name].js',
      },
    },
  },
})
