import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const config=JSON.parse(await readFile(new URL('../capacitor.config.json',import.meta.url)))
assert.equal(config.appId,'com.noircess.stoxa')
assert.equal(config.webDir,'dist-mobile')
const manifest=JSON.parse(await readFile(new URL('../public/manifest.webmanifest',import.meta.url)))
assert.equal(manifest.display,'standalone')
assert.ok(manifest.icons.length)
assert.ok(config.includePlugins.includes('@capacitor-mlkit/barcode-scanning'))
assert.ok(!config.includePlugins.includes('@capacitor/push-notifications'))
assert.equal(config.server.cleartext,false)
console.log('Mobile configuration checks passed')
