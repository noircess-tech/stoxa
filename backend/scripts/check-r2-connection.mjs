import 'dotenv/config'
import { verifyR2Connection } from '../src/modules/storage/r2-diagnostic.js'
const bucket=process.env.R2_PRIVATE_BUCKET
if (!process.argv.includes('--verify') || !['stoxa-private','stoxa-private-preview'].includes(bucket) || ((bucket==='stoxa-private'||process.env.VERCEL_ENV==='production')&&!process.argv.includes('--confirm-production'))) {
 console.error('Specify --verify and, for stoxa-private or production, --confirm-production. This checks only one random synthetic object.')
 process.exit(1)
}
try { console.log(await verifyR2Connection()) }
catch(error) { console.error(error.message);process.exitCode=1 }
