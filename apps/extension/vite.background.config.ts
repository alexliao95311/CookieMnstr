import { defineConfig } from 'vite'

// The MV3 background service worker and content script must be plain,
// self-contained scripts (no ES module import/export), so they are built
// as separate IIFE bundles into the same dist/ directory used by the
// popup/side-panel build.
export default defineConfig({
  build: {
    emptyOutDir: false,
    rollupOptions: {
      input: {
        background: 'src/background/serviceWorker.ts',
        content: 'src/content/contentScript.ts',
      },
      output: {
        format: 'iife',
        entryFileNames: '[name].js',
      },
    },
  },
})
