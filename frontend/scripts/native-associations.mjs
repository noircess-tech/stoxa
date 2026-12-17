import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { nativeOrigin } from './native-config.mjs'

export function associationDocuments(teamId, fingerprints) {
  if (!/^[A-Z0-9]{10}$/.test(teamId)) throw new Error('A valid Apple Team ID is required.')
  if (!fingerprints.length || fingerprints.some(value=>!/^([A-F0-9]{2}:){31}[A-F0-9]{2}$/.test(value))) throw new Error('Valid Android signing SHA-256 fingerprints are required.')
  return {
    'assetlinks.json': [{
      relation: ['delegate_permission/common.handle_all_urls'],
      target: { namespace:'android_app', package_name:'com.noircess.stoxa', sha256_cert_fingerprints:[...new Set(fingerprints)] },
    }],
    'apple-app-site-association': {
      applinks: { apps:[], details:[{
        appID:teamId+'.com.noircess.stoxa',
        paths:['/workspace','/workspace/*','/organisations/*/dashboard','/organisations/*/dashboard/*','/onboarding/payment/*','/onboarding/status/*'],
      }] },
    },
  }
}
if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  if (!process.argv.includes('--generate')) throw new Error('Pass --generate to write local app association documents.')
  const origin=nativeOrigin(process.env.VITE_API_URL)
  const fingerprints=(process.env.STOXA_ANDROID_SIGNING_SHA256||'').split(',').map(x=>x.trim().toUpperCase()).filter(Boolean)
  const files=associationDocuments(process.env.STOXA_APPLE_TEAM_ID||'',fingerprints)
  const target=fileURLToPath(new URL('../native-associations/',import.meta.url))
  await mkdir(target,{recursive:true})
  for(const [name,document] of Object.entries(files)) await writeFile(path.join(target,name),JSON.stringify(document,null,2)+'\n')
  console.log('Generated local association documents. Publish only after approval at '+origin+'/.well-known/ with application/json and no redirect.')
}
