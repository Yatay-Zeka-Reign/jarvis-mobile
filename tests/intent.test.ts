import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseIntent, fold } from '../src/logic/intent.ts';

// 2026-11-30 10:00 yerel saat
const now = new Date(2026, 10, 30, 10, 0, 0);

test('fold Türkçe', () => assert.equal(fold('İŞÇİ Ğüzel ÇIKIŞ'), 'isci guzel cikis'));

test('alarm: saat 7\'ye alarm kur → yarın 07:00', () => {
  const i = parseIntent("Saat 7'ye alarm kur", now);
  assert.deepEqual(i, { type: 'alarm', hour: 7, minute: 0, label: 'JARVIS alarmı' });
});
test('alarm: 14:30 ve akşam/gece dönüşümü', () => {
  const a = parseIntent('alarm kur 14:30', now) as any;
  assert.equal(a.hour, 14); assert.equal(a.minute, 30);
  const b = parseIntent('akşam 8 buçuk alarm ayarla', now) as any;
  assert.equal(b.hour, 20); assert.equal(b.minute, 30);
});
test('alarm: 10 dakika sonra', () => {
  const a = parseIntent('10 dakika sonra alarm kur', now) as any;
  assert.equal(a.type, 'alarm'); assert.equal(a.hour, 10); assert.equal(a.minute, 10);
});
test('zamanlayıcı', () => {
  assert.deepEqual(parseIntent('5 dakikalık zamanlayıcı kur', now), { type: 'timer', seconds: 300, label: 'JARVIS zamanlayıcı' });
  assert.equal((parseIntent('on beş dakika zamanlayıcı başlat', now) as any).seconds, 900);
  assert.equal((parseIntent('1 saat 30 dakika zamanlayıcı', now) as any).seconds, 5400);
});
test('hatırlatıcı metni ve zamanı', () => {
  const r = parseIntent("Yarın saat 9'da annemi aramayı hatırlat", now) as any;
  assert.equal(r.type, 'reminder');
  assert.equal(r.text, 'annemi aramayı');
  const d = new Date(r.at);
  assert.equal(d.getDate(), 1); assert.equal(d.getHours(), 9);
  const r2 = parseIntent('20 dakika sonra ilacımı almamı hatırlat', now) as any;
  assert.equal(r2.at, now.getTime() + 20 * 60000);
  assert.equal(r2.text, 'ilacımı almamı');
  assert.equal((parseIntent('süt almayı hatırlat', now) as any).at, null);
});
test('notlar', () => {
  assert.deepEqual(parseIntent('Not al: süt ve ekmek almayı unutma', now), { type: 'note_add', text: 'süt ve ekmek almayı unutma' });
  assert.deepEqual(parseIntent('toplantı yarın 3te diye not al', now), { type: 'note_add', text: 'toplantı yarın 3te' });
  assert.deepEqual(parseIntent('notlarımı göster', now), { type: 'note_list' });
});
test('uygulama aç', () => {
  assert.deepEqual(parseIntent("YouTube'u aç", now), { type: 'open_app', app: 'youtube' });
  assert.deepEqual(parseIntent('ayarları aç', now), { type: 'open_app', app: 'settings' });
  assert.deepEqual(parseIntent('alarmlarımı göster', now), { type: 'open_app', app: 'alarms' });
});
test('sistem bilgisi', () => {
  assert.deepEqual(parseIntent('pil kaç', now), { type: 'sysinfo', what: 'battery' });
  assert.deepEqual(parseIntent('ne kadar boş depolama var', now), { type: 'sysinfo', what: 'storage' });
  assert.deepEqual(parseIntent('saat kaç', now), { type: 'sysinfo', what: 'time' });
  assert.deepEqual(parseIntent('sistem durumu', now), { type: 'sysinfo', what: 'all' });
});
test('sohbet', () => {
  assert.deepEqual(parseIntent('Bana Osmanlı tarihini kısaca anlat', now), { type: 'chat' });
  assert.deepEqual(parseIntent('merhaba nasılsın', now), { type: 'chat' });
});

test('hava durumu', () => {
  assert.deepEqual(parseIntent('hava durumu nasıl', now), { type: 'weather' });
  assert.deepEqual(parseIntent('bugün hava kaç derece', now), { type: 'weather' });
  assert.deepEqual(parseIntent('yağmur yağacak mı', now), { type: 'weather' });
  assert.deepEqual(parseIntent('hava neden mavi', now), { type: 'chat' });
  assert.deepEqual(parseIntent('galeriyi aç', now), { type: 'open_app', app: 'gallery' });
});
