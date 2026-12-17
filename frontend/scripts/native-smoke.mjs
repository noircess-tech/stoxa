import { spawnSync } from 'node:child_process'
const platform=process.argv[2]
const app='com.noircess.stoxa'
function run(command,args) {
  const result=spawnSync(command,args,{stdio:'inherit'})
  if(result.status!==0)throw new Error(command+' failed; confirm the test device is connected and the app installed.')
}
if(!process.argv.includes('--test-device')) throw new Error('Use --test-device only with a dedicated test installation.')
if(platform==='android') {
  run('adb',['get-state'])
  run('adb',['shell','am','start','-W','-n',app+'/.MainActivity'])
  run('adb',['shell','pidof',app])
} else if(platform==='ios') {
  if(process.platform!=='darwin') throw new Error('iOS Simulator smoke checks require macOS.')
  run('xcrun',['simctl','launch','booted',app])
} else throw new Error('Specify android or ios.')
console.log('Launch smoke check passed. Continue the device acceptance checklist; this is not a full device test.')
