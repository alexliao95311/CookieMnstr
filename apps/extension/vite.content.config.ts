import { defineConfig } from 'vite'

// The MV3 content script must be a plain, self-contained script (no ES
// module import/export), so it is built as its own IIFE bundle. See
// vite.background.config.ts for why this is a separate config.
export default defineConfig({
  build: {
    emptyOutDir: false,
    rollupOptions: {
      input: {
        content: 'src/content/contentScript.ts',
      },
      output: {
        format: 'iife',
        entryFileNames: '[name].js',
      },
    },
  },
})
