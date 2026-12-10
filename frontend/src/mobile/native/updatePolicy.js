export function compareVersions(left, right) {
  const parse = value => typeof value === 'string' && /^\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(value) ? value.split('.').map(Number) : null
  const a = parse(left), b = parse(right)
  if (!a || !b) throw new Error('Invalid release version.')
  for (let i=0;i<3;i++) if (a[i]!==b[i]) return Math.sign(a[i]-b[i])
  return 0
}
export function releaseUrl(value, origin) {
  if (!value) return null
  const base = new URL(origin), url = new URL(value, base)
  if (base.protocol !== 'https:' || url.protocol !== 'https:' || url.origin !== base.origin || url.username || url.password || url.hash || url.search) throw new Error('Release URL must use the configured HTTPS API origin.')
  return url.href
}
export function readStoreUpdate(manifest, platform, installed) {
  const entry = manifest?.[platform]
  if (!entry || compareVersions(entry.version, installed) <= 0) return null
  const url = new URL(entry.storeUrl)
  if (url.protocol !== 'https:' || url.username || url.password || url.hash || url.port) throw new Error('Invalid store URL.')
  if (platform === 'android') {
    if (url.hostname !== 'play.google.com' || url.pathname !== '/store/apps/details' || url.searchParams.get('id') !== 'com.noircess.stoxa' || [...url.searchParams.keys()].some(key=>key!=='id')) throw new Error('Invalid Play Store listing.')
  } else if (platform === 'ios') {
    if (url.hostname !== 'apps.apple.com' || !/^\/(?:[a-z]{2}\/)?app\/(?:[^/]+\/)?id\d+$/.test(url.pathname) || url.search) throw new Error('Invalid App Store listing.')
  } else return null
  return { version: entry.version, url: url.href }
}
