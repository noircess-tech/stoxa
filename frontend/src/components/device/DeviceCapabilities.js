import {isNative} from '../../mobile/platform.js'
export function deviceCapabilities(){return {isNative,canScan:isNative||Boolean(navigator.mediaDevices?.getUserMedia),canUseCamera:isNative||Boolean(navigator.mediaDevices?.getUserMedia),canShare:isNative||Boolean(navigator.share)}}
