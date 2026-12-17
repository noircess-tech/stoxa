import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'
import { isNative } from '../platform.js'
export async function tactileFeedback(kind = 'selection') {
  if (!isNative) return
  try {
    if (kind === 'success' || kind === 'error') await Haptics.notification({ type: kind === 'success' ? NotificationType.Success : NotificationType.Error })
    else await Haptics.impact({ style: ImpactStyle.Light })
  } catch { /* Feedback must not interrupt business operations. */ }
}
