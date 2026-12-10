import { mkdir, copyFile, readFile, writeFile, access, readdir } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import sharp from 'sharp'
import { loadEnv } from 'vite'
import { nativeOrigin, nativeVersion, configureAndroidManifest, installSwiftBridge, configureAndroidLaunchTheme } from './native-config.mjs'

import { createLaunchArtwork, launchBrandSvg } from './native-launch-artwork.mjs'
import { launcherVariant } from './launcher-icon.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const platform = process.argv[2]
if (!['android','ios'].includes(platform)) throw new Error('Specify android or ios')
if (platform === 'ios' && process.platform !== 'darwin') throw new Error('iOS preparation requires macOS and Xcode')
const env = { ...loadEnv('production', root, 'VITE_'), ...process.env }
const origin = nativeOrigin(env.VITE_API_URL)
const host = new URL(origin).hostname
const pkg = JSON.parse(await readFile(path.join(root,'package.json'),'utf8'))
const { version, build } = nativeVersion(env.STOXA_MOBILE_VERSION || pkg.version, env.STOXA_MOBILE_BUILD || '1')
const native = path.join(root,platform)
const file = p => path.join(root,p)
const exists = async p => { try { await access(p); return true } catch { return false } }
const run = (command,args,cwd=root) => {
  const result = spawnSync(command,args,{cwd,stdio:'inherit',shell:process.platform==='win32'})
  if (result.status !== 0) throw new Error(command + ' failed')
}
const cap = args => run(process.platform==='win32'?'npx.cmd':'npx',['--no-install','cap',...args])
const edit = async (p,fn) => { const original=await readFile(p,'utf8'); const next=fn(original); if (original!==next) await writeFile(p,next) }
const icon = await readFile(file('../mobile/assets/icons/stoxa-app-icon.png'))
// Retain the original icon for the separate branded splash artwork.
const launcherSource = await readFile(file('public/images/branding/stoxa-launcher-icon.svg'),'utf8')
const launcherPng = (size, variant = 'full') => sharp(Buffer.from(launcherVariant(launcherSource,variant))).resize(size,size).png()
const opaqueIcon = size => launcherPng(size).flatten({background:'#290750'})
if (!await exists(file('dist-mobile/index.html'))) throw new Error('Run npm run build:mobile first.')
if (!await exists(native)) cap(['add',platform,...(platform==='ios'?['--packagemanager','CocoaPods']:[])])
if (platform==='android') {
  const main=file('android/app/src/main'), dir=path.join(main,'java/com/noircess/stoxa'), res=path.join(main,'res')
  await mkdir(dir,{recursive:true})
  await copyFile(file('native-templates/android/StoxaSessionVaultPlugin.java'),path.join(dir,'StoxaSessionVaultPlugin.java'))
  await edit(path.join(dir,'MainActivity.java'),source=>{
    if (source.includes('registerPlugin(StoxaSessionVaultPlugin.class)')) return source
    if (!/extends BridgeActivity\s*\{\s*\}/.test(source)) throw new Error('Unsupported MainActivity; register the vault before super.onCreate.')
    return source.replace(/extends BridgeActivity\s*\{\s*\}/,'extends BridgeActivity {\n @Override public void onCreate(android.os.Bundle state) {\n registerPlugin(StoxaSessionVaultPlugin.class);\n super.onCreate(state);\n }\n}')
  })
  await edit(path.join(main,'AndroidManifest.xml'),source=>configureAndroidManifest(source,host))
  await mkdir(path.join(res,'xml'),{recursive:true})
  await writeFile(path.join(res,'xml/stoxa_backup_rules.xml'),'<?xml version="1.0" encoding="utf-8"?><full-backup-content><exclude domain="sharedpref" path="stoxa_vault.xml"/></full-backup-content>')
  await writeFile(path.join(res,'xml/stoxa_data_extraction_rules.xml'),'<?xml version="1.0" encoding="utf-8"?><data-extraction-rules><cloud-backup><exclude domain="sharedpref" path="stoxa_vault.xml"/></cloud-backup><device-transfer><exclude domain="sharedpref" path="stoxa_vault.xml"/></device-transfer></data-extraction-rules>')
  for (const [density,size] of Object.entries({mdpi:48,hdpi:72,xhdpi:96,xxhdpi:144,xxxhdpi:192})) {
    const target=path.join(res,'mipmap-'+density)
    await mkdir(target,{recursive:true})
    for (const name of ['ic_launcher','ic_launcher_round']) await opaqueIcon(size).toFile(path.join(target,name+'.png'))
    // Adaptive icons use 108dp independent background and transparent mark layers.
    const adaptiveSize=Math.round(size*108/48)
    await launcherPng(adaptiveSize,'background').toFile(path.join(target,'stoxa_launcher_background.png'))
    await launcherPng(adaptiveSize,'foreground').toFile(path.join(target,'stoxa_launcher_foreground.png'))
  }
  // Preserve template adaptive icon declarations, but replace their foreground/background resources.
  for (const entry of await readdir(res,{withFileTypes:true})) {
    if (!entry.isDirectory() || !entry.name.startsWith('drawable')) continue
    const splash=path.join(res,entry.name,'splash.png')
    if (!await exists(splash)) continue
    const {width,height}=await sharp(splash).metadata()
    const artwork=await createLaunchArtwork(icon,width,height)
    await artwork.toFile(splash+'.tmp')
    await copyFile(splash+'.tmp',splash)
    await (await import('node:fs/promises')).unlink(splash+'.tmp')
  }
  // Keep the adaptive launcher and round launcher consistent across system masks.
  const adaptive=path.join(res,'mipmap-anydpi-v26')
  await mkdir(adaptive,{recursive:true})
  for (const name of ['ic_launcher.xml','ic_launcher_round.xml']) {
    await writeFile(path.join(adaptive,name),'<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@mipmap/stoxa_launcher_background"/><foreground android:drawable="@mipmap/stoxa_launcher_foreground"/></adaptive-icon>\n')
  }
  // Android 12+ controls the system launch layout; branding is a 200 x 80 dp drawable.
  for (const [density,scale] of Object.entries({mdpi:1,hdpi:1.5,xhdpi:2,xxhdpi:3,xxxhdpi:4})) {
    const target=path.join(res,'drawable-'+density)
    await mkdir(target,{recursive:true})
    await sharp(launchBrandSvg(Math.round(200*scale),Math.round(80*scale))).png().toFile(path.join(target,'stoxa_launch_brand.png'))
  }
  for (const entry of await readdir(res,{withFileTypes:true})) {
    if (!entry.isDirectory() || !entry.name.startsWith('values')) continue
    const p=path.join(res,entry.name,'styles.xml')
    if (await exists(p)) await edit(p,xml=>xml.includes('name="AppTheme.NoActionBarLaunch"')?configureAndroidLaunchTheme(xml):xml)
  }
  await writeFile(path.join(res,'values/stoxa_colors.xml'),'<resources><color name="stoxa_icon_background">#190735</color></resources>')
  await edit(file('android/app/build.gradle'),source=>source.replace(/versionCode\s+\d+/,'versionCode '+build).replace(/versionName\s+"[^"]+"/,'versionName "'+version+'"'))
} else {
  if (!await exists(file('ios/App/Podfile'))) throw new Error('ML Kit barcode scanning requires the CocoaPods iOS template. Regenerate the unmodified native project using CocoaPods.')
  const app=file('ios/App/App')
  const vault=await readFile(file('native-templates/ios/StoxaSessionVaultPlugin.swift'),'utf8')
  const bridge=await readFile(file('native-templates/ios/StoxaBridgeViewController.swift'),'utf8')
  // Use the already compiled AppDelegate source to avoid fragile Xcode project file IDs.
  await edit(path.join(app,'AppDelegate.swift'),source=>installSwiftBridge(source,vault,bridge))
  await edit(path.join(app,'Base.lproj/Main.storyboard'),source=>source.replace(/customClass="CAPBridgeViewController"\s+customModule="Capacitor"(?:\s+customModuleProvider="[^"]*")?/,'customClass="StoxaBridgeViewController" customModule="App" customModuleProvider="target"'))
  const plist=path.join(app,'Info.plist')
  for (const [key,value] of Object.entries({NSCameraUsageDescription:'STOXA uses the camera to scan barcodes and capture profile pictures.',NSPhotoLibraryUsageDescription:'STOXA lets you choose a profile picture or document.',CFBundleShortVersionString:version,CFBundleVersion:build})) {
    const result=spawnSync('/usr/libexec/PlistBuddy',['-c','Set :'+key+' '+value,plist],{stdio:'ignore'})
    if(result.status!==0) run('/usr/libexec/PlistBuddy',['-c','Add :'+key+' string '+value,plist])
  }
  const assets=path.join(app,'Assets.xcassets')
  const appIcon=path.join(assets,'AppIcon.appiconset')
  await mkdir(appIcon,{recursive:true})
  await opaqueIcon(1024).toFile(path.join(appIcon,'AppIcon-1024.png'))
  await writeFile(path.join(appIcon,'Contents.json'),JSON.stringify({images:[{filename:'AppIcon-1024.png',idiom:'universal',platform:'ios',size:'1024x1024'}],info:{author:'xcode',version:1}},null,2))
  const splash=path.join(assets,'Splash.imageset')
  if(await exists(splash)) {
    const contents=JSON.parse(await readFile(path.join(splash,'Contents.json'),'utf8'))
    for(const image of contents.images.filter(image=>image.filename)) {
      const target=path.join(splash,image.filename)
      const {width,height}=await sharp(target).metadata()
      const artwork=await createLaunchArtwork(icon,width,height)
      await artwork.toFile(target+'.tmp')
      await copyFile(target+'.tmp',target)
      await (await import('node:fs/promises')).unlink(target+'.tmp')
    }
  }
  const entitlement=path.join(app,'Stoxa.entitlements')
  await writeFile(entitlement,'<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict><key>com.apple.developer.associated-domains</key><array><string>applinks:'+host+'</string></array></dict></plist>')
  await copyFile(file('native-templates/ios/PrivacyInfo.xcprivacy'),path.join(app,'PrivacyInfo.xcprivacy'))
  run('ruby',[file('scripts/configure-ios-project.rb'),file('ios/App/App.xcodeproj'),version,build])

}
cap(['sync',platform])
console.log('STOXA native '+platform+' prepared ('+version+' build '+build+').')
