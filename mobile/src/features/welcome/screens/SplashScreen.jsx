import { useEffect, useRef } from 'react'
import { AccessibilityInfo, Animated, StyleSheet, Text, View } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaView } from 'react-native-safe-area-context'
import { BrandIcon, LaunchBackground, PurpleFill, colors } from '../components/LaunchVisuals.jsx'
export default function SplashScreen({ onReady }) {
  const opacity = useRef(new Animated.Value(1)).current
  useEffect(() => {
    let mounted = true, animation
    const timer = setTimeout(onReady, 1050)
    AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (mounted && !reduced) {
        opacity.setValue(0.5)
        animation = Animated.timing(opacity, { toValue: 1, duration: 450, useNativeDriver: true })
        animation.start()
      }
    }).catch(() => {})
    return () => { mounted = false; clearTimeout(timer); animation?.stop() }
  }, [onReady, opacity])
  return <View style={styles.screen}>
    <LaunchBackground splash /><StatusBar style="light" />
    <SafeAreaView style={styles.safe}>
      <Animated.View style={[styles.brand, { opacity }]}>
        <BrandIcon size={110} />
        <Text accessibilityRole="header" style={styles.wordmark}>STOXA</Text>
        <Text style={styles.powered}>Powered by NOIRCESS</Text>
      </Animated.View>
      <View style={styles.bottom} accessibilityRole="progressbar" accessibilityLabel="Loading STOXA">
        <View style={styles.track}><View style={styles.indicator}><PurpleFill /></View></View>
        <Text style={styles.loading}>LOADING STOXA...</Text>
      </View>
    </SafeAreaView>
  </View>
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg }, safe: { flex: 1, alignItems: 'center' },
  brand: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 13, paddingBottom: 52 },
  wordmark: { color: '#FFFFFF', fontSize: 47, letterSpacing: 6, fontWeight: '700' },
  powered: { color: '#E4D6F3', fontSize: 13, letterSpacing: 1.6, fontWeight: '500' },
  bottom: { position: 'absolute', bottom: '13%', width: '62%', maxWidth: 280, alignItems: 'center', gap: 17 },
  track: { height: 6, width: '100%', backgroundColor: '#452263', borderRadius: 6, overflow: 'hidden' },
  indicator: { width: '58%', height: '100%', borderRadius: 6, overflow: 'hidden', backgroundColor: '#CA80FF' },
  loading: { color: '#DDD0EF', fontSize: 10, letterSpacing: 2.4 },
})
