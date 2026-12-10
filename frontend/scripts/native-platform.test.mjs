import test from 'node:test'
import assert from 'node:assert/strict'
import { nativeOrigin, nativeVersion, configureAndroidManifest, installSwiftBridge, configureAndroidLaunchTheme } from './native-config.mjs'
import { nativeBackAction } from '../src/mobile/native/navigation.js'
import { compareVersions, releaseUrl, readStoreUpdate } from '../src/mobile/native/updatePolicy.js'
import { resolveMobileLink } from '../src/mobile/links.js'

test('native generation accepts only an HTTPS origin and valid version', () => {
  assert.equal(nativeOrigin('https://example.invalid/'),'https://example.invalid')
  for (const value of ['', '/', 'http://example.invalid', 'https://user@example.invalid', 'https://example.invalid/api', 'https://example.invalid:8080', 'https://example.invalid/?a=1']) assert.throws(()=>nativeOrigin(value))
  assert.deepEqual(nativeVersion('1.2.3','42'),{version:'1.2.3',build:'42'})
  assert.throws(()=>nativeVersion('1.2.3','0'))
  assert.throws(()=>nativeVersion('1.2.3-beta','42'))
})
test('Android manifest preparation preserves app declarations and excludes vault backups', () => {
  const source = '<manifest><application android:allowBackup="true"><activity><intent-filter/></activity></application><uses-permission android:name="android.permission.INTERNET"/></manifest>'
  const result = configureAndroidManifest(source,'example.invalid')
  assert.match(result,/android:allowBackup="false"/)
  assert.match(result,/android:usesCleartextTraffic="false"/)
  assert.match(result,/android:dataExtractionRules="@xml\/stoxa_data_extraction_rules"/)
  assert.match(result,/android:name="android.permission.CAMERA"/)
  assert.match(result,/android:autoVerify="true"/)
  const again = configureAndroidManifest(result,'other.invalid')
  assert.equal((again.match(/STOXA APP LINKS -->/g)||[]).length,2)
  assert.equal((again.match(/android.permission.CAMERA/g)||[]).length,1)
  assert.ok(!again.includes('example.invalid'))
  assert.ok(again.includes('other.invalid'))
})
test('Swift registration is replaceable without duplicating the vault class',()=>{
  const source='import UIKit\nclass AppDelegate {}'
  const first=installSwiftBridge(source,'class Vault {}','class Bridge {}')
  assert.equal(installSwiftBridge(first,'class Vault {}','class Bridge {}'),first)
})
test('native back closes dialogs and keyboards before traversing safe history',()=>{
  const context={dialogOpen:false,keyboardOpen:false,canGoBack:true,index:3,pathname:'/workspace/account'}
  assert.equal(nativeBackAction({...context,dialogOpen:true,keyboardOpen:true}),'dialog')
  assert.equal(nativeBackAction({...context,keyboardOpen:true}),'keyboard')
  assert.equal(nativeBackAction(context),'history')
  assert.equal(nativeBackAction({...context,index:0}),'/workspace')
  assert.equal(nativeBackAction({...context,index:0,pathname:'/workspace'}),'stay')
  assert.equal(nativeBackAction({...context,index:0,pathname:'/auth/login'}),'/welcome')
})
test('store updates require trusted HTTPS feed and matching store identifiers',()=>{
  assert.equal(compareVersions('1.10.0','1.2.9'),1)
  assert.equal(compareVersions('1.0.0','1.0.0'),0)
  assert.throws(()=>compareVersions('1.2-beta','1.0.0'))
  assert.equal(releaseUrl('/mobile-release.json','https://example.invalid'),'https://example.invalid/mobile-release.json')
  assert.throws(()=>releaseUrl('https://other.invalid/release.json','https://example.invalid'))
  const android={version:'1.1.0',storeUrl:'https://play.google.com/store/apps/details?id=com.noircess.stoxa'}
  assert.equal(readStoreUpdate({android},'android','1.0.0').version,'1.1.0')
  assert.equal(readStoreUpdate({android},'android','1.1.0'),null)
  assert.throws(()=>readStoreUpdate({android:{...android,storeUrl:'https://evil.invalid'}},'android','1.0.0'))
  assert.throws(()=>readStoreUpdate({android:{...android,storeUrl:'https://play.google.com/store/apps/details?id=other.app'}},'android','1.0.0'))
  assert.equal(readStoreUpdate({ios:{version:'1.1.0',storeUrl:'https://apps.apple.com/ke/app/stoxa/id123456789'}},'ios','1.0.0').version,'1.1.0')
})
test('native links reject encoded path separators and marketing routes',()=>{
  const origin='https://example.invalid'
  for(const path of ['/workspace%2fadmin','/workspace/%5cadmin','/workspace/%00','/pricing','/admin','/organisations/abc/dashboard-other']) assert.equal(resolveMobileLink(origin+path,origin),null)
  assert.equal(resolveMobileLink(origin+'/onboarding/payment/ORG-123/PAY-123',origin),'/onboarding/payment/ORG-123/PAY-123')
})

test('app-link association documents require actual signing identity', async ()=>{
  const { associationDocuments } = await import('./native-associations.mjs')
  assert.throws(()=>associationDocuments('INVALID',[]))
  const fingerprint=Array(32).fill('AB').join(':')
  const docs=associationDocuments('ABCDE12345',[fingerprint])
  assert.equal(docs['assetlinks.json'][0].target.package_name,'com.noircess.stoxa')
  assert.equal(docs['apple-app-site-association'].applinks.details[0].appID,'ABCDE12345.com.noircess.stoxa')
  assert.throws(()=>associationDocuments('ABCDE12345',['not-a-fingerprint']))
})

test('native launch theme is branded and repeatable without changing launcher icon',()=>{
  const original='<resources><style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen"><item name="windowSplashScreenBackground">#190735</item><item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher</item><item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item></style></resources>'
  const next=configureAndroidLaunchTheme(original)
  assert.match(next, /#0B0717/)
  assert.match(next, /android:windowSplashScreenBrandingImage">@drawable\/stoxa_launch_brand/)
  assert.match(next, /windowSplashScreenAnimatedIcon">@mipmap\/ic_launcher/)
  assert.match(next, /postSplashScreenTheme/)
  assert.equal(configureAndroidLaunchTheme(next),next)
})

test('launcher icon preserves the exact STOXA mark and generates independent adaptive layers',async()=>{
  const { readFile }=await import('node:fs/promises')
  const { launcherVariant }=await import('./launcher-icon.mjs')
  const sharp=(await import('sharp')).default
  const old=await readFile(new URL('../public/images/branding/stoxa-app-icon.svg',import.meta.url),'utf8')
  const source=await readFile(new URL('../public/images/branding/stoxa-launcher-icon.svg',import.meta.url),'utf8')
  const paths=svg=>Array.from(svg.matchAll(/<path d="([^"]+)" fill="#FFFFFF"\/>/g),m=>m[1])
  assert.equal(paths(old).length,2)
  assert.deepEqual(paths(source),paths(old))
  assert.deepEqual(paths(launcherVariant(source,'foreground')),paths(old))
  assert.deepEqual(paths(launcherVariant(source,'maskable')),paths(old))
  assert.equal(paths(launcherVariant(source,'background')).length,0)
  const fg=await sharp(Buffer.from(launcherVariant(source,'foreground'))).resize(108,108).ensureAlpha().raw().toBuffer()
  assert.equal(fg[3],0)
  const bg=await sharp(Buffer.from(launcherVariant(source,'background'))).resize(108,108).ensureAlpha().raw().toBuffer()
  assert.equal(bg[3],255)
  const full=await sharp(Buffer.from(source)).resize(1024,1024).png().toBuffer()
  const metadata=await sharp(full).metadata()
  assert.equal(metadata.width,1024)
  assert.equal(metadata.height,1024)
})
