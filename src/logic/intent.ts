export type Intent =
  | { type: 'alarm'; hour: number; minute: number; label: string }
  | { type: 'timer'; seconds: number; label: string }
  | { type: 'reminder'; at: number | null; text: string }
  | { type: 'note_add'; text: string }
  | { type: 'note_list' }
  | { type: 'open_app'; app: string }
  | { type: 'sysinfo'; what: 'battery' | 'ram' | 'storage' | 'all' | 'time' }
  | { type: 'weather' }
  | { type: 'chat' };

const MAP: Record<string, string> = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u' };
/** Küçük harfe çevirir ve Türkçe karakterleri ASCII'ye indirir. Uzunluk korunur (1:1). */
export function fold(s: string): string {
  const lower = s.toLocaleLowerCase('tr-TR');
  let out = '';
  for (const ch of lower) out += MAP[ch] ?? ch;
  return out;
}

const UNIT: Record<string, number> = { bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9 };
const TENS: Record<string, number> = { on: 10, yirmi: 20, otuz: 30, kirk: 40, elli: 50 };

function wordNum(w: string | undefined): number | null {
  if (!w) return null;
  const parts = w.trim().split(/\s+/);
  let total = 0;
  for (const p of parts) {
    if (p in TENS) total += TENS[p];
    else if (p in UNIT) total += UNIT[p];
    else return null;
  }
  return total;
}

const NUMW = '(?:(?:on|yirmi|otuz|kirk|elli)(?:\\s+(?:bir|iki|uc|dort|bes|alti|yedi|sekiz|dokuz))?|bir|iki|uc|dort|bes|alti|yedi|sekiz|dokuz)';

/** "10 dakika", "1 saat 30 dakika", "yarim saat", "on bes dakika" → saniye */
export function parseDuration(a: string): { seconds: number } | null {
  let seconds = 0, hit = false;
  const units: [string, number][] = [['saat|sa', 3600], ['dakika|dk', 60], ['saniye|sn', 1]];
  for (const [u, mult] of units) {
    const d = new RegExp(`(\\d+)\\s*(?:${u})(?:lik)?\\b`).exec(a);
    if (d) { seconds += parseInt(d[1], 10) * mult; hit = true; continue; }
    const w = new RegExp(`\\b(${NUMW})\\s+(?:${u})(?:lik)?\\b`).exec(a);
    if (w) { const n = wordNum(w[1]); if (n !== null) { seconds += n * mult; hit = true; } }
  }
  if (/\byarim saat\b/.test(a)) { seconds += 1800; hit = true; }
  return hit ? { seconds } : null;
}

interface Clock { hour: number; minute: number }

function applyPeriod(h: number, a: string): number {
  if (/\b(aksam|ogleden sonra)\b/.test(a) && h < 12) return h + 12;
  if (/\bgece\b/.test(a)) { if (h === 12) return 0; if (h >= 6 && h < 12) return h + 12; }
  return h;
}

export function parseClock(a: string): Clock | null {
  let m = /(\d{1,2})\s*[:.]\s*(\d{2})\b/.exec(a);
  if (m) return { hour: applyPeriod(+m[1], a), minute: +m[2] };

  m = /\bsaat\s*(\d{1,2})(?!\d)(?:\s*(bucuk))?/.exec(a);
  if (m) return { hour: applyPeriod(+m[1], a), minute: m[2] ? 30 : 0 };

  m = new RegExp(`\\bsaat\\s+(${NUMW})(?:\\s*(bucuk))?`).exec(a);
  if (m) {
    const n = wordNum(m[1]);
    if (n !== null && n >= 1 && n <= 12) return { hour: applyPeriod(n, a), minute: m[2] ? 30 : 0 };
  }

  m = /\b(sabah|ogleden sonra|ogle|aksam|gece)\s*(\d{1,2})(?!\d)(?:\s*(bucuk))?/.exec(a);
  if (m) return { hour: applyPeriod(+m[2], a), minute: m[3] ? 30 : 0 };
  return null;
}

/** orijinal metinden, a üzerinde eşleşen aralıkları siler */
function strip(orig: string, a: string, res: RegExp[]): string {
  const chars = Array.from(orig);
  const mask = new Array(chars.length).fill(false);
  for (const r of res) {
    const g = new RegExp(r.source, r.flags.includes('g') ? r.flags : r.flags + 'g');
    let m: RegExpExecArray | null;
    while ((m = g.exec(a)) !== null) {
      for (let i = m.index; i < m.index + m[0].length && i < mask.length; i++) mask[i] = true;
      if (m[0].length === 0) g.lastIndex++;
    }
  }
  let out = '';
  for (let i = 0; i < chars.length; i++) if (!mask[i]) out += chars[i];
  return out.replace(/['’]\w{0,3}(?=\s|$)/g, ' ').replace(/\s+/g, ' ').replace(/^[\s,.:;!?-]+|[\s,.:;!?-]+$/g, '').trim();
}

const APPS: [RegExp, string][] = [
  [/whatsapp/, 'whatsapp'], [/youtube/, 'youtube'], [/spotify/, 'spotify'], [/instagram/, 'instagram'],
  [/telegram/, 'telegram'], [/ayarlar|\bayar\b/, 'settings'], [/kamera/, 'camera'],
  [/harita|\bmaps\b|yol tarifi/, 'maps'], [/tarayici|chrome|internet/, 'browser'],
  [/rehber|kisiler/, 'contacts'], [/telefon|arama ekran/, 'dialer'], [/alarmlar/, 'alarms'], [/galeri|fotograflar/, 'gallery'],
];

const TIME_RES = [
  /(\d{1,2})\s*[:.]\s*(\d{2})/, /\bsaat\s*\d{1,2}(?:\s*bucuk)?/, new RegExp(`\\bsaat\\s+${NUMW}(?:\\s*bucuk)?`),
  /(sabah|ogleden sonra|ogle|aksam|gece)\s*\d{1,2}(?:\s*bucuk)?/,
  /\d+\s*(saat|sa|dakika|dk|saniye|sn)(lik)?\b/, new RegExp(`\\b${NUMW}\\s+(saat|dakika|dk|saniye|sn)(lik)?\\b`), /\byarim saat\b/,
  /\b(sabah|ogleden sonra|ogle|aksam|gece)\b/, /\b(yarin|bugun)\b/, /\b(sonra|icinde)\b/, /\bsaat\b/,
];
const FILLER = [/\b(bana|beni|lutfen|kur|ayarla|ekle|koy|calsin|cal|olustur|diye|bir)\b/];

export function parseIntent(text: string, now: Date = new Date()): Intent {
  const a = fold(text);
  const dur = parseDuration(a);
  const clock = parseClock(a);
  const tomorrow = /\byarin\b/.test(a);
  const relative = /\b(sonra|icinde)\b/.test(a);

  const resolve = (): Date | null => {
    if (dur && relative) return new Date(now.getTime() + dur.seconds * 1000);
    if (clock) {
      const d = new Date(now);
      d.setHours(clock.hour, clock.minute, 0, 0);
      if (tomorrow) d.setDate(d.getDate() + 1);
      else if (d.getTime() <= now.getTime()) d.setDate(d.getDate() + 1);
      return d;
    }
    return null;
  };

  if (/zamanlayici|geri sayim|kronometre|\bsayac\b/.test(a) && dur) {
    return { type: 'timer', seconds: dur.seconds, label: 'JARVIS zamanlayıcı' };
  }

  if (/\balarm/.test(a)) {
    const when = resolve();
    if (when && !/\b(goster|listele|sil|iptal)\b/.test(a)) {
      const label = strip(text, a, [/\balarm\w*/, ...TIME_RES, ...FILLER]);
      return { type: 'alarm', hour: when.getHours(), minute: when.getMinutes(), label: label || 'JARVIS alarmı' };
    }
    if (/\b(goster|listele|ac)\b/.test(a)) return { type: 'open_app', app: 'alarms' };
  }

  if (/hatirlat/.test(a)) {
    const when = resolve();
    const body = strip(text, a, [/\bhatirlat\w*/, ...TIME_RES, ...FILLER]);
    return { type: 'reminder', at: when ? when.getTime() : null, text: body };
  }

  if (/\bnot(lar|larim|larimi)?\b/.test(a) && /\b(goster|oku|listele|neler|getir)\b/.test(a)) return { type: 'note_list' };
  const nm = /\bnot\s+(al|et|tut|yaz|ekle)\b[:,]?\s*/.exec(a);
  if (nm) {
    const chars = Array.from(text);
    const after = chars.slice(nm.index + nm[0].length).join('').trim();
    const before = chars.slice(0, nm.index).join('').replace(/\b(sunu|bunu|diye|lutfen)\b/gi, '').trim();
    return { type: 'note_add', text: (after || before).replace(/^[\s,.:;-]+|[\s,.:;-]+$/g, '') };
  }

  if (/\b(ac|acar misin|acsana|calistir|baslat)\b/.test(a)) {
    for (const [re, app] of APPS) if (re.test(a)) return { type: 'open_app', app };
  }

  if (/hava durumu|\bhava\b.*\b(kac derece|nasil|sicak|soguk|yagmurlu|acik)\b|\bkac derece\b|yagmur yagacak mi/.test(a)) return { type: 'weather' };
  if (/\b(pil|batarya|sarj)/.test(a)) return { type: 'sysinfo', what: 'battery' };
  if (/\b(ram|bellek)\b/.test(a)) return { type: 'sysinfo', what: 'ram' };
  if (/depolama|bos yer|\bdisk\b/.test(a)) return { type: 'sysinfo', what: 'storage' };
  if (/(sistem|cihaz|telefon).*(durum|bilgi)|durum raporu/.test(a)) return { type: 'sysinfo', what: 'all' };
  if (/saat kac|tarih ne|bugun gunlerden|hangi gun|zaman ne/.test(a)) return { type: 'sysinfo', what: 'time' };

  return { type: 'chat' };
}
