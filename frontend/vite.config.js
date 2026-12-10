import sharp from 'sharp'
import { launcherVariant } from './scripts/launcher-icon.mjs'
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
    async generateBundle() {
      const source = readFileSync(new URL('./public/images/branding/stoxa-launcher-icon.svg', import.meta.url),'utf8')
      const raster = (size, variant = 'full') => sharp(Buffer.from(launcherVariant(source,variant))).resize(size,size).png().toBuffer()
      this.emitFile({ type: 'asset', fileName: 'stoxa-app-icon.png', source: await raster(1024) })
      for (const size of [192, 512]) {
        this.emitFile({type:'asset',fileName:'stoxa-icon-'+size+'.png',source:await raster(size)})
      }
      this.emitFile({type:'asset',fileName:'stoxa-icon-maskable.png',source:await raster(512,'maskable')})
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
