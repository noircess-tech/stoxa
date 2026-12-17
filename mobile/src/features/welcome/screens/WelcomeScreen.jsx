import { useEffect, useRef, useState } from 'react'
import { Animated, AccessibilityInfo, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Glyph, InsightsArtwork, LaunchBackground, ModulesArtwork, PlatformArtwork, PurpleFill, colors } from '../components/LaunchVisuals.jsx'

const slides = [
  { title: 'Run your business', accent: 'on STOXA.', description: 'Streamline operations, connect processes, and control workflows across your organisation.', Artwork: PlatformArtwork, items: ['Operations', 'Workflows', 'Control'] },
  { title: 'Powerful business', accent: 'modules, all in one.', description: 'Manage key business areas with integrated modules for finance, sales, inventory, people, and more.', Artwork: ModulesArtwork, items: [['Inventory','inventory'], ['Finance','finance'], ['Sales','sales'], ['Human Capital','people']] },
  { title: 'Turn data into', accent: 'smarter decisions.', description: 'Get real-time insights, track performance across your operations, and fuel continuous growth.', Artwork: InsightsArtwork, items: [['Real-time insights','bolt'], ['Performance tracking','target'], ['Business growth','growth']] },
]
function LaunchButton({ label, onPress, primary = false, style }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.button, primary ? styles.primary : styles.secondary, style, pressed && styles.pressed]}>
    {primary && <PurpleFill />}<Text style={styles.buttonText}>{label}</Text>
  </Pressable>
}
export default function WelcomeScreen({ onSignIn, onRegister }) {
  const [index, setIndex] = useState(0)
  const [reduceMotion, setReduceMotion] = useState(true)
  const opacity = useRef(new Animated.Value(1)).current
  const { width, height } = useWindowDimensions()
  const scale = Math.max(0.5, Math.min(1, (width - 50) / 320, height < 700 ? 0.79 : 1))
  const slide = slides[index], last = index === slides.length - 1, Artwork = slide.Artwork
  useEffect(() => {
    let mounted = true
    AccessibilityInfo.isReduceMotionEnabled().then(value => { if (mounted) setReduceMotion(value) }).catch(() => {})
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion)
    return () => { mounted = false; subscription.remove() }
  }, [])
  useEffect(() => {
    opacity.setValue(reduceMotion ? 1 : 0.35)
    const animation = Animated.timing(opacity, { toValue: 1, duration: reduceMotion ? 0 : 230, useNativeDriver: true })
    animation.start()
    return () => animation.stop()
  }, [index, reduceMotion, opacity])
  return <View style={styles.screen}>
    <LaunchBackground />
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.top}>
          {!last && <Pressable accessibilityRole="button" onPress={() => setIndex(slides.length - 1)} hitSlop={8} style={styles.skip}><Text style={styles.skipText}>Skip</Text></Pressable>}
        </View>
        <Animated.View style={[styles.body, { opacity }]}>
          <View style={{ height: 270 * scale, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ transform: [{ scale }], width: 320, height: 270 }}><Artwork /></View>
          </View>
          <Text accessibilityRole="header" style={styles.heading}>{slide.title}{'\n'}<Text style={styles.accent}>{slide.accent}</Text></Text>
          <Text style={styles.description}>{slide.description}</Text>
          <View style={styles.features}>
            {slide.items.map(item => typeof item === 'string'
              ? <View key={item} style={styles.chip}><Text style={styles.chipText}>✓ {item}</Text></View>
              : <View key={item[0]} style={styles.feature}><Glyph kind={item[1]} size={25} /><Text style={styles.featureText}>{item[0]}</Text></View>)}
          </View>
        </Animated.View>
        <View style={styles.footer}>
          <View style={[styles.dots, last && { justifyContent: 'center' }]}>
            {slides.map((_,i) => <Pressable key={i} accessibilityRole="button" accessibilityLabel={'Onboarding page ' + (i+1)} accessibilityState={{ selected: i === index }} onPress={() => setIndex(i)} style={styles.dotHit}><View style={[styles.dot, i === index && styles.activeDot]} /></Pressable>)}
          </View>
          {last ? <View style={styles.actions}>
            <LaunchButton primary label="Get Started" onPress={onRegister} />
            <LaunchButton label="Sign In" onPress={onSignIn} />
          </View> : <LaunchButton primary label="Next" onPress={() => setIndex(i => Math.min(i + 1, slides.length - 1))} style={styles.next} />}
        </View>
      </ScrollView>
    </SafeAreaView>
  </View>
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg }, safe: { flex: 1 },
  scroll: { flexGrow: 1, width: '100%', maxWidth: 460, alignSelf: 'center', paddingHorizontal: 25, paddingBottom: 22 },
  top: { minHeight: 43, alignItems: 'flex-end', justifyContent: 'center' },
  skip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  skipText: { color: '#FFFFFF', fontSize: 15, fontWeight: '500' },
  body: { flexGrow: 1, justifyContent: 'center', paddingBottom: 20 },
  heading: { color: '#FFFFFF', fontSize: 30, lineHeight: 35, fontWeight: '800', letterSpacing: -0.75, marginTop: 14 },
  accent: { color: colors.accent }, description: { color: colors.muted, fontSize: 16, lineHeight: 23, marginTop: 13 },
  features: { flexDirection: 'row', gap: 7, justifyContent: 'space-between', alignItems: 'center', marginTop: 23 },
  chip: { flexShrink: 1, borderWidth: 1, borderColor: '#8656B0', backgroundColor: '#251335', borderRadius: 20, paddingHorizontal: 9, paddingVertical: 7 },
  chipText: { color: '#F2E4FF', fontSize: 11, fontWeight: '500' },
  feature: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', gap: 5 },
  featureText: { color: '#E5D9ED', fontSize: 11, lineHeight: 15, textAlign: 'center' },
  footer: { paddingTop: 5, gap: 12 }, dots: { flexDirection: 'row', alignItems: 'center' },
  dotHit: { width: 28, height: 44, justifyContent: 'center', alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 5, backgroundColor: '#69458C' },
  activeDot: { backgroundColor: '#FFFFFF', borderColor: '#C572FF', borderWidth: 1, shadowColor: '#B94CFF', shadowOpacity: 1, shadowRadius: 8, elevation: 4 },
  actions: { gap: 11 },
  button: { minHeight: 53, borderRadius: 29, justifyContent: 'center', alignItems: 'center', overflow: 'hidden', borderWidth: 1 },
  primary: { backgroundColor: '#9421E0', borderColor: '#E0A1FF' }, secondary: { backgroundColor: '#150D25', borderColor: '#A976C9' },
  pressed: { opacity: 0.72 }, buttonText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  next: { alignSelf: 'flex-end', minWidth: 118, paddingHorizontal: 24 },
})
