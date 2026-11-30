import * as Location from 'expo-location';
import { getSetting, setSetting } from './db';

export interface Weather { temp: number; code: number; isDay: boolean; city: string; ts: number }

export async function cachedWeather(): Promise<Weather | null> {
  try { const s = await getSetting('weather'); return s ? JSON.parse(s) : null; } catch { return null; }
}

/** İnternet varsa Open-Meteo'dan (anahtarsız, ücretsiz) günceller; yoksa sessizce önbelleği korur. */
export async function refreshWeather(): Promise<Weather | null> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) return null;
    const pos = (await Location.getLastKnownPositionAsync()) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
    if (!pos) return null;
    const { latitude, longitude } = pos.coords;

    let city = (await cachedWeather())?.city ?? '';
    try {
      const p = (await Location.reverseGeocodeAsync({ latitude, longitude }))[0];
      city = p?.city || p?.subregion || p?.region || city;
    } catch {}

    const ctl = new AbortController();
    const to = setTimeout(() => ctl.abort(), 8000);
    const r = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code,is_day&timezone=auto`,
      { signal: ctl.signal },
    );
    clearTimeout(to);
    const j = await r.json();
    const w: Weather = { temp: Math.round(j.current.temperature_2m), code: j.current.weather_code, isDay: j.current.is_day === 1, city: city || 'Konum', ts: Date.now() };
    await setSetting('weather', JSON.stringify(w));
    return w;
  } catch { return null; }
}

export type WKind = 'clear' | 'partly' | 'cloud' | 'fog' | 'rain' | 'snow' | 'storm';
export function kindOf(code: number): WKind {
  if (code === 0) return 'clear';
  if (code <= 2) return 'partly';
  if (code === 3) return 'cloud';
  if (code === 45 || code === 48) return 'fog';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'storm';
  return 'cloud';
}
const TR: Record<WKind, string> = { clear: 'açık', partly: 'parçalı bulutlu', cloud: 'bulutlu', fog: 'sisli', rain: 'yağmurlu', snow: 'karlı', storm: 'fırtınalı' };
export const describe = (code: number) => TR[kindOf(code)];
