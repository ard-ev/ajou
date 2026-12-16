import { AudioManager } from 'react-native-audio-api';

/**
 * Output categories that mean "sound goes to the ears separately".
 * iOS reports AVAudioSession port types (e.g. Headphones, BluetoothA2DPOutput),
 * Android reports AudioDeviceInfo types (e.g. TYPE_WIRED_HEADPHONES, TYPE_BLUETOOTH_A2DP).
 */
const HEADPHONE_PATTERN = /headphone|headset|bluetooth|a2dp|ble|usb|hearing|line ?out/i;
const SPEAKER_PATTERN = /speaker|receiver|earpiece|builtin/i;

export async function headphonesConnected(): Promise<boolean> {
  try {
    const info = await AudioManager.getDevicesInfo();
    // iOS: current route is authoritative.
    if (info.currentOutputs.length > 0) {
      return info.currentOutputs.some(
        (d) => HEADPHONE_PATTERN.test(d.category) && !SPEAKER_PATTERN.test(d.category),
      );
    }
    // Android: any attached headphone-type output means audio is routed there.
    return info.availableOutputs.some(
      (d) => HEADPHONE_PATTERN.test(d.category) && !SPEAKER_PATTERN.test(d.category),
    );
  } catch {
    return false;
  }
}

/** Calls back whenever the audio route changes (headphones in or out). */
export function onRouteChange(cb: (headphones: boolean) => void): () => void {
  const sub = AudioManager.addSystemEventListener('routeChange', async () => {
    cb(await headphonesConnected());
  });
  return () => sub?.remove();
}
