import sharp from 'sharp'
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
      const source = readFileSync(new URL('../mobile/assets/icons/stoxa-app-icon.png', import.meta.url))
      this.emitFile({ type: 'asset', fileName: 'stoxa-app-icon.png', source })
      for (const size of [192, 512]) {
        this.emitFile({type:'asset',fileName:'stoxa-icon-'+size+'.png',source:await sharp(source).resize(size,size).png().toBuffer()})
      }
      this.emitFile({type:'asset',fileName:'stoxa-icon-maskable.png',source:await sharp(source).resize(360,360).extend({top:76,bottom:76,left:76,right:76,background:'#7000c7'}).png().toBuffer()})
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
