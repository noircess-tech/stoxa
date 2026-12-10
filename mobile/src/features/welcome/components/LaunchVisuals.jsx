import { Image, StyleSheet, Text, View } from 'react-native'

export const colors = { bg: '#0B0717', text: '#FFFFFF', muted: '#D3CADF', accent: '#D18AFF' }
export function BrandIcon({ size = 96 }) {
  return <Image source={require('../../../../assets/icons/stoxa-app-icon.png')} resizeMode="contain"
    style={{ width: size, height: size, borderRadius: size * 0.18 }} accessible accessibilityLabel="STOXA" />
}
export function LaunchBackground({ splash = false }) {
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    <Image accessible={false} source={splash ? require('../../../../assets/images/launch/splash-glow.png') : require('../../../../assets/images/launch/onboarding-glow.png')} resizeMode="stretch" style={{ width: '100%', height: '100%' }} />
  </View>
}
export function PurpleFill() {
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    <Image accessible={false} source={require('../../../../assets/images/launch/button-gradient.png')} resizeMode="stretch" style={{ width: '100%', height: '100%' }} />
  </View>
}
export function Glyph({ kind, size = 34 }) {
  const c = '#E8CDFF', line = { borderColor: c, borderWidth: 1.6 }
  return <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }} accessible={false}>
    {kind === 'chart' ? <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: size * 0.76 }}>
      {[0.35, 0.62, 0.95].map((h,i) => <View key={i} style={{ width: size * 0.16, height: size * h * 0.76, borderRadius: 1, backgroundColor: c }} />)}
    </View> : kind === 'layers' ? <View style={{ width: size, height: size }}>
      {[0,1,2].map(i => <View key={i} style={{ ...line, position: 'absolute', width: size * 0.52, height: size * 0.52, left: size * 0.24, top: size * (0.04 + i * 0.18), transform: [{ rotate: '45deg' }], backgroundColor: '#27123E' }} />)}
    </View> : kind === 'finance' ? <View style={{ width: size * 0.72, height: size * 0.8 }}>
      {[0,1,2].map(i => <View key={i} style={{ ...line, position: 'absolute', width: '100%', height: size * 0.36, borderRadius: size, top: size * (0.4 - i * 0.18), backgroundColor: '#27123E' }} />)}
    </View> : kind === 'sales' ? <View style={{ ...line, width: size * 0.7, height: size * 0.65, borderRadius: 4, marginTop: size * 0.16 }}>
      <View style={{ ...line, width: size * 0.33, height: size * 0.28, borderRadius: 9, position: 'absolute', top: -size * 0.19, alignSelf: 'center', borderBottomWidth: 0 }} />
    </View> : kind === 'people' ? <View style={{ flexDirection: 'row', gap: 3, alignItems: 'center' }}>
      {[0,1].map(i => <View key={i} style={{ alignItems: 'center', gap: 2 }}>
        <View style={{ ...line, width: size * 0.25, height: size * 0.25, borderRadius: size }} />
        <View style={{ ...line, width: size * 0.41, height: size * 0.29, borderTopLeftRadius: 10, borderTopRightRadius: 10, borderBottomLeftRadius: 3, borderBottomRightRadius: 3 }} />
      </View>)}
    </View> : kind === 'bolt' || kind === 'target' || kind === 'growth' ? <Text style={{ color: c, fontSize: size * 0.8 }}>{kind === 'bolt' ? 'ϟ' : kind === 'target' ? '◎' : '↗'}</Text>
    : <View style={{ ...line, width: size * 0.64, height: size * 0.64, transform: [{ rotate: '30deg' }], borderRadius: 3 }}>
      <View style={{ position: 'absolute', top: '49%', width: '100%', height: 1.5, backgroundColor: c }} />
      <View style={{ position: 'absolute', left: '49%', height: '100%', width: 1.5, backgroundColor: c }} />
    </View>}
  </View>
}
function GlassTile({ kind, style, brand = false }) {
  return <View style={[styles.tile, style, brand && styles.brandTile]}>
    <View style={styles.glassShine} />
    {brand ? <BrandIcon size={63} /> : <Glyph kind={kind} size={42} />}
  </View>
}
const modules = [['Inventory','inventory'], ['Finance','finance'], ['Sales','sales'], ['Human Capital','people']]
export function PlatformArtwork() {
  return <View style={styles.artboard} accessible={false} importantForAccessibility="no-hide-descendants">
    <View style={styles.orbit} />
    <GlassTile kind="chart" style={{ left: 25, top: 19, transform: [{ rotate: '-9deg' }] }} />
    <GlassTile kind="layers" style={{ right: 23, top: 29, transform: [{ rotate: '9deg' }] }} />
    <GlassTile kind="inventory" style={{ left: 19, bottom: 22, transform: [{ rotate: '-5deg' }] }} />
    <GlassTile kind="people" style={{ right: 17, bottom: 18, transform: [{ rotate: '6deg' }] }} />
    <GlassTile brand style={{ left: 100, top: 80, width: 118, height: 118, transform: [{ rotate: '4deg' }] }} />
  </View>
}
export function ModulesArtwork() {
  return <View style={styles.artboard} accessible={false} importantForAccessibility="no-hide-descendants">
    {modules.map(([name,kind],i) => <View key={name} style={[styles.module, {
      top: 24 + i * 51, left: 30 + i * 4, right: 29 - i * 4,
      transform: [{ rotate: (7 - i * 4) + 'deg' }], borderColor: i === 3 ? '#DF9FFF' : '#8D59BB',
    }]}>
      <View style={styles.glassShine} /><Glyph kind={kind} size={30} /><Text style={styles.moduleLabel}>{name}</Text>
    </View>)}
  </View>
}
export function InsightsArtwork() {
  return <View style={styles.artboard} accessible={false} importantForAccessibility="no-hide-descendants">
    <View style={styles.insights}>
      <View style={styles.glassShine} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Glyph kind="chart" size={20} /><Text style={styles.moduleLabel}>Business Insights</Text></View>
      <View style={styles.chart}>
        <View style={StyleSheet.absoluteFill}>{[0,1,2,3].map(i => <View key={i} style={{ position: 'absolute', bottom: i * 23, width: '100%', height: 1, backgroundColor: '#4C2B68' }} />)}</View>
        {[17,28,39,52,47,67,79,94].map((h,i) => <View key={i} style={{ flex: 1, height: h, backgroundColor: i > 4 ? '#B95CFC' : '#7B28C1', borderTopLeftRadius: 3, borderTopRightRadius: 3, borderTopWidth: 1, borderColor: '#D58BFF' }} />)}
      </View>
      {[0,1].map(i => <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
        <View style={{ width: 9, height: 9, borderRadius: 8, backgroundColor: '#B45CF8' }} /><View style={{ flex: 1, height: 7, borderRadius: 8, backgroundColor: '#4A2668' }} />
      </View>)}
    </View>
    <View style={styles.metric}><Text style={{ color: '#FFF', fontWeight: '700', fontSize: 16 }}>+24%</Text></View>
  </View>
}
const styles = StyleSheet.create({
  artboard: { width: 320, height: 270, alignSelf: 'center' },
  tile: { position: 'absolute', width: 94, height: 94, borderRadius: 19, borderWidth: 1.2, borderColor: '#B982E8', backgroundColor: '#27163D', justifyContent: 'center', alignItems: 'center', shadowColor: '#A63FFF', shadowOpacity: 0.7, shadowRadius: 14, shadowOffset: { width: 0, height: 3 }, elevation: 5 },
  brandTile: { backgroundColor: '#4A1A79', borderColor: '#E7B5FF', elevation: 9 },
  glassShine: { position: 'absolute', left: 2, right: 2, top: 2, height: '35%', backgroundColor: 'rgba(214,164,255,0.10)', borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  orbit: { position: 'absolute', top: 80, left: 9, right: 9, height: 113, borderWidth: 2, borderColor: '#A643EE', borderRadius: 180, transform: [{ rotate: '-20deg' }], shadowColor: '#B64FFF', shadowRadius: 16, shadowOpacity: 0.9 },
  module: { position: 'absolute', height: 69, borderRadius: 16, borderWidth: 1.2, backgroundColor: '#291443', flexDirection: 'row', gap: 12, alignItems: 'center', paddingHorizontal: 18, shadowColor: '#A54AFF', shadowOpacity: 0.6, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 5 },
  moduleLabel: { color: '#FFF', fontWeight: '600', fontSize: 14 },
  insights: { position: 'absolute', top: 31, left: 18, right: 18, height: 202, borderRadius: 19, borderWidth: 1.2, borderColor: '#D08AFF', backgroundColor: '#211136', padding: 15, shadowColor: '#AF42FF', shadowOpacity: 0.8, shadowRadius: 17, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  chart: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', gap: 7, marginTop: 12 },
  metric: { position: 'absolute', top: 14, right: 5, paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: '#D18AFF', backgroundColor: '#4D1A7C', elevation: 9 },
})
