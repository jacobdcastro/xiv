import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
// Deep import: `vocs dev` boots Vite with `configFile: false`, so the only way
// to extend optimizeDeps is to run plain `vite` with the same plugin stack the
// CLI composes internally — and the waku-aware plugin is not on the package's
// public export map. Pinned to the dist build; revisit on vocs upgrades.
import { vocs } from './node_modules/vocs/dist/waku/vite'

export default defineConfig({
  plugins: [react(), vocs()],
  // Mermaid is an optional vocs peer, so it is missing from vocs's own
  // optimizeDeps include list. Unprebundled, its CJS deps (dayjs et al.) are
  // served raw in dev and `import('mermaid')` dies on a missing `default`
  // export. Prebundling flattens the graph with CJS interop.
  optimizeDeps: { include: ['mermaid'] },
  server: { port: 1414, strictPort: true },
})
