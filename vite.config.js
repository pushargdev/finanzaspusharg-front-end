import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Every build gets a unique id. The running app polls version.json and reloads itself when the id changes.
const BUILD_ID = String(Date.now())

export default defineConfig({
  base: './',
  define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
  plugins: [
    react(),
    {
      name: 'emit-version-json',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ buildId: BUILD_ID }) })
      },
    },
  ],
  server: {
    port: 3000,
    open: true
  }
})
