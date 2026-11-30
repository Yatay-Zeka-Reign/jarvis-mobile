import * as Speech from 'expo-speech';

export async function hasTurkishVoice(): Promise<boolean> {
  try {
    const v = await Speech.getAvailableVoicesAsync();
    return v.some((x) => x.language?.toLowerCase().startsWith('tr'));
  } catch { return true; }
}

export function speak(text: string, onStart?: () => void, onDone?: () => void) {
  Speech.stop();
  Speech.speak(text.replace(/[*#_`]/g, ''), {
    language: 'tr-TR', rate: 1.0, pitch: 0.95,
    onStart, onDone, onStopped: onDone, onError: onDone,
  });
}
export const stopSpeaking = () => Speech.stop();
