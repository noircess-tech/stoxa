import { defineConfig, mergeConfig } from 'vite'
import base from './vite.config.js'
export default defineConfig(mergeConfig(base, { build: { outDir: 'dist-mobile' }, define: { 'import.meta.env.VITE_MOBILE_BUILD': JSON.stringify('true') } }))
