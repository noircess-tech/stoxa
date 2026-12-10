import {mkdir,copyFile,readFile,writeFile,access} from 'node:fs/promises'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
const root=fileURLToPath(new URL('../',import.meta.url))
const platform=process.argv[2]
if(!['android','ios'].includes(platform))throw new Error('Specify android or ios')
if(platform==='ios'&&process.platform!=='darwin')throw new Error('iOS preparation requires macOS and Xcode')
const run=(args)=>{const result=spawnSync(process.platform==='win32'?'npx.cmd':'npx',args,{cwd:root,stdio:'inherit',shell:process.platform==='win32'});if(result.status!==0)throw new Error('Capacitor command failed')}
try{await access(path.join(root,platform))}catch{run(['cap','add',platform])}
if(platform==='android'){
 const dir=path.join(root,'android/app/src/main/java/com/noircess/stoxa')
 await mkdir(dir,{recursive:true})
 await copyFile(path.join(root,'native-templates/android/StoxaSessionVaultPlugin.java'),path.join(dir,'StoxaSessionVaultPlugin.java'))
 const activity=path.join(dir,'MainActivity.java')
 let source=await readFile(activity,'utf8')
 if(!source.includes('registerPlugin(StoxaSessionVaultPlugin.class)')){
 if(!/extends BridgeActivity\s*\{\s*\}/.test(source))throw new Error('Register vault manually in custom MainActivity')
 source=source.replace(/extends BridgeActivity\s*\{\s*\}/,'extends BridgeActivity {\n @Override public void onCreate(android.os.Bundle state) {\n registerPlugin(StoxaSessionVaultPlugin.class);\n super.onCreate(state);\n }\n}')
 await writeFile(activity,source)
 }
}else{
 await copyFile(path.join(root,'native-templates/ios/StoxaSessionVaultPlugin.swift'),path.join(root,'ios/App/App/StoxaSessionVaultPlugin.swift'))
 console.log('Add Swift vault to Xcode target and register bridge controller per native-templates/README.md')
}
run(['cap','sync',platform])
