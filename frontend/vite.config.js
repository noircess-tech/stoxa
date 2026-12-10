import { readFileSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'

const frontendRoot = fileURLToPath(new URL('.', import.meta.url))
const sharedRoot = fileURLToPath(new URL('../shared', import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss(), {
    name: 'stoxa-pwa-icon',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'stoxa-app-icon.png', source: readFileSync(new URL('../mobile/assets/icons/stoxa-app-icon.png', import.meta.url)) })
    },
  }],
  server: {
    port: 5173,
    strictPort: true,
    fs: { allow: [frontendRoot, sharedRoot] },
    proxy: {
      '/api': 'http://127.0.0.1:4000',
    },
  },
})
