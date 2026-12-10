export function nativeOrigin(value) {
  const url = new URL(value || '')
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash || url.port) throw new Error('VITE_API_URL must be an absolute HTTPS origin without a path or port.')
  return url.origin
}
export function nativeVersion(version, build) {
  if (!/^\d+\.\d+\.\d+$/.test(version) || !/^[1-9]\d{0,8}$/.test(String(build))) throw new Error('Invalid mobile version or build number.')
  return { version, build: String(build) }
}
export function configureAndroidManifest(source, host) {
  if (!source.includes('</manifest>') || !source.includes('</activity>') || !source.includes('<application')) throw new Error('Unexpected Android manifest template.')
  const attribute = (text, key, value) => {
    const pattern = new RegExp('\\s+android:' + key + '="[^"]*"')
    return pattern.test(text) ? text.replace(pattern, ' android:' + key + '="' + value + '"') : text.replace('<application', '<application android:' + key + '="' + value + '"')
  }
  source = source.replace(/<application\b[^>]*>/, tag => attribute(attribute(attribute(tag,'allowBackup','false'),'usesCleartextTraffic','false'),'dataExtractionRules','@xml/stoxa_data_extraction_rules'))
  source = source.replace(/<application\b[^>]*>/, tag => attribute(tag,'fullBackupContent','@xml/stoxa_backup_rules'))
  const marker = /<!-- STOXA APP LINKS -->[\s\S]*?<!-- END STOXA APP LINKS -->/
  source = source.replace(marker, '')
  source = source.replace('</activity>', '<!-- STOXA APP LINKS -->\n<intent-filter android:autoVerify="true"><action android:name="android.intent.action.VIEW"/><category android:name="android.intent.category.DEFAULT"/><category android:name="android.intent.category.BROWSABLE"/><data android:scheme="https" android:host="' + host + '" android:pathPrefix="/workspace"/><data android:scheme="https" android:host="' + host + '" android:pathPrefix="/organisations/"/><data android:scheme="https" android:host="' + host + '" android:pathPrefix="/onboarding/payment/"/><data android:scheme="https" android:host="' + host + '" android:pathPrefix="/onboarding/status/"/></intent-filter>\n<!-- END STOXA APP LINKS -->\n</activity>')
  if (!source.includes('android.permission.CAMERA')) source = source.replace('</manifest>', '<uses-permission android:name="android.permission.CAMERA"/>\n<uses-feature android:name="android.hardware.camera" android:required="false"/>\n</manifest>')
  if (!source.includes('com.google.mlkit.vision.DEPENDENCIES')) source = source.replace('</application>', '<meta-data android:name="com.google.mlkit.vision.DEPENDENCIES" android:value="barcode_ui"/>\n</application>')
  return source
}
export function installSwiftBridge(source, vault, bridge) {
  return source.replace(/\n\/\/ BEGIN STOXA BRIDGE[\s\S]*?\/\/ END STOXA BRIDGE\n?/g, '') + '\n// BEGIN STOXA BRIDGE\n' + vault + '\n' + bridge + '\n// END STOXA BRIDGE\n'
}

export function configureAndroidLaunchTheme(xml) {
  const theme = /<style\b[^>]*\bname="AppTheme\.NoActionBarLaunch"[^>]*>[\s\S]*?<\/style>/
  if (!theme.test(xml)) throw new Error('Unexpected Capacitor launch theme.')
  return xml.replace(theme, block => {
    for (const [key,value] of Object.entries({
      windowSplashScreenBackground:'#0B0717',
      windowSplashScreenAnimatedIcon:'@mipmap/ic_launcher',
      'android:windowSplashScreenBrandingImage':'@drawable/stoxa_launch_brand',
    })) {
      const pattern = new RegExp('\\s*<item\\s+name="' + key + '">[\\s\\S]*?<\\/item>', 'g')
      block = block.replace(pattern, '')
      block = block.replace(/\s*<\/style>$/, '\n        <item name="' + key + '">' + value + '</item>\n    </style>')
    }
    return block
  })
}
