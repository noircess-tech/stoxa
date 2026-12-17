import { launcherVariant } from './scripts/launcher-icon.mjs'
import { readFileSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'

const frontendRoot = fileURLToPath(new URL('.', import.meta.url))
const sharedRoot = fileURLToPath(new URL('../shared', import.meta.url))

// sharp is an optional native module used for PWA icon rasterization. The build
// must not hard-fail in environments where sharp cannot be installed (e.g. Windows
// without native build tooling). In that case PWA icon generation is skipped.
function loadSharp() {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    return require('sharp')
  } catch {
    return null
  }
}
const sharp = loadSharp()

const pwaIconPlugin = sharp ? {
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
} : null

export default defineConfig({
  plugins: [react(), tailwindcss(), ...(pwaIconPlugin ? [pwaIconPlugin] : [])],
  server: {
    port: 5173,
    strictPort: true,
    fs: { allow: [frontendRoot, sharedRoot] },
    proxy: {
      '/api': 'http://127.0.0.1:4000',
    },
  },
})
