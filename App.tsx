import React, { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StatusBar, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSharedValue, withTiming } from 'react-native-reanimated';
import { EnergyCore, CoreState, stateColor } from './src/components/EnergyCore';
import { HudBackground } from './src/components/HudBackground';
import { MicDock } from './src/components/MicDock';
import { Panel } from './src/components/Panel';
import { Icon, IconName } from './src/components/Icon';
import { SystemSheet } from './src/components/SystemSheet';
import { WeatherIcon } from './src/components/WeatherIcon';
import { C, glow } from './src/theme';
import { parseIntent } from './src/logic/intent';
import { selectModel, stepDown, Selection, LlmSpec } from './src/logic/modelSelect';
import { getProfile, getLiveStats, LiveStats } from './src/services/device';
import { ensureLlm, ensureWhisper } from './src/services/modelManager';
import { loadLlm, ask, stopGeneration } from './src/services/llm';
import { loadWhisper, listenOnce, stopListening } from './src/services/stt';
import { speak, stopSpeaking, hasTurkishVoice } from './src/services/tts';
import { execute, setupNotifications } from './src/services/tools';
import { cachedWeather, refreshWeather, Weather } from './src/services/weather';
import { addMessage, recentMessages, listNotes, upcomingReminders, getSetting, setSetting, Msg } from './src/services/db';

const DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const pad = (n: number) => String(n).padStart(2, '0');
const hello = () => { const h = new Date().getHours(); return h < 6 ? 'İyi geceler!' : h < 12 ? 'Günaydın!' : h < 18 ? 'İyi günler!' : 'İyi akşamlar!'; };
const stamp = () => { const d = new Date(); return `[${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}]`; };

function DateCard() {
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  return (
    <Panel style={{ flex: 1 }} pad={10} cut={14}>
      <View style={{ alignItems: 'center' }}>
        <Text style={[{ color: C.text, fontFamily: C.mono, fontSize: 24, fontWeight: '700', letterSpacing: 2 }, glow(C.cyan, 8)]}>{pad(now.getHours())}:{pad(now.getMinutes())}<Text style={{ fontSize: 13, color: C.sub }}>:{pad(now.getSeconds())}</Text></Text>
        <Text style={{ color: C.text, fontSize: 12.5, marginTop: 2 }}>{now.getDate()} {MONTHS[now.getMonth()]} {now.getFullYear()}</Text>
        <Text style={{ color: C.sub, fontSize: 12 }}>{DAYS[now.getDay()]}</Text>
      </View>
    </Panel>
  );
}

function WeatherCard({ w }: { w: Weather | null }) {
  return (
    <Panel style={{ flex: 1 }} pad={10} cut={14}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {w ? <WeatherIcon code={w.code} isDay={w.isDay} size={50} /> : <View style={{ width: 50, height: 50 }} />}
        <View style={{ flex: 1 }}>
          <Text style={[{ color: C.text, fontSize: 28, fontWeight: '300' }, glow(C.cyan, 8)]}>{w ? `${w.temp}°C` : '—°C'}</Text>
          {w ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Icon name="pin" size={12} color={C.cyan} />
              <Text style={{ color: C.text, fontSize: 12.5 }} numberOfLines={1}>{w.city}</Text>
            </View>
          ) : <Text style={{ color: C.sub, fontSize: 10.5 }}>internetle güncellenir</Text>}
        </View>
      </View>
    </Panel>
  );
}

function Shortcut({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ flex: 1 }}>
      <Panel cut={10} pad={0}>
        <View style={{ height: 58, alignItems: 'center', justifyContent: 'center', gap: 3 }}>
          <Icon name={icon} size={24} color={C.cyan} />
          <Text style={{ color: C.sub, fontFamily: C.mono, fontSize: 9, letterSpacing: 1 }}>{label}</Text>
        </View>
      </Panel>
    </Pressable>
  );
}

function Main() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const level = useSharedValue(0);
  const [core, setCore] = useState<CoreState>('idle');
  const [boot, setBoot] = useState('Cihaz analiz ediliyor…');
  const [bootPct, setBootPct] = useState(0);
  const [ready, setReady] = useState(false);
  const [sel, setSel] = useState<Selection | null>(null);
  const [reply, setReply] = useState(hello());
  const [heard, setHeard] = useState('');
  const [input, setInput] = useState('');
  const [kbOn, setKbOn] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [sheet, setSheet] = useState(false);
  const [stats, setStats] = useState<LiveStats | null>(null);
  const [cpu, setCpu] = useState(0.1);
  const [tps, setTps] = useState(0);
  const [tasks, setTasks] = useState<string[]>([]);
  const [logs, setLogs] = useState<string[]>([]);
  const [weather, setWeather] = useState<Weather | null>(null);
  const busy = useRef(false);
  const voiceRef = useRef(true);
  voiceRef.current = voiceOn;

  const log = useCallback((m: string) => setLogs((l) => [...l.slice(-59), `${stamp()} ${m}`]), []);

  const refreshTasks = useCallback(async () => {
    const [r, n] = await Promise.all([upcomingReminders(4), listNotes(4)]);
    setTasks([
      ...r.map((x) => `⏰ ${pad(new Date(x.at).getHours())}:${pad(new Date(x.at).getMinutes())}  ${x.text}`),
      ...n.map((x) => `📝 ${x.text}`),
    ]);
  }, []);

  // canlı göstergeler (CPU = JS iş parçacığı yükü tahmini; sistem CPU'su değildir)
  useEffect(() => {
    let last = Date.now();
    const lagTimer = setInterval(() => {
      const t = Date.now(); const lag = Math.max(0, t - last - 500); last = t;
      setCpu(Math.min(1, (busy.current ? 0.55 : 0.08) + lag / 300));
    }, 500);
    const statTimer = setInterval(() => { getLiveStats().then(setStats).catch(() => {}); }, 3000);
    getLiveStats().then(setStats).catch(() => {});
    return () => { clearInterval(lagTimer); clearInterval(statTimer); };
  }, []);

  // hava durumu: önce önbellek, sonra (internet varsa) güncelle
  useEffect(() => {
    let alive = true;
    const upd = async () => {
      const w = await refreshWeather();
      if (alive && w) { setWeather(w); log(`Hava durumu güncellendi: ${w.city} ${w.temp}°C`); }
    };
    cachedWeather().then((w) => alive && w && setWeather(w));
    upd();
    const t = setInterval(upd, 30 * 60 * 1000);
    return () => { alive = false; clearInterval(t); };
  }, []);

  // açılış: analiz → model seç → indir → yükle
  useEffect(() => {
    (async () => {
      try {
        await setupNotifications();
        const profile = await getProfile();
        let chosen = selectModel(profile);
        log(`Cihaz analizi: RAM ${profile.totalRamGB.toFixed(1)} GB, boş depo ${profile.freeStorageGB.toFixed(0)} GB`);
        const saved = await getSetting('llm_tier');
        if (saved && saved !== chosen.llm.tier) {
          let s: LlmSpec | null = chosen.llm;
          while (s && s.tier !== saved) s = stepDown(s.tier);
          if (s) chosen = { ...chosen, llm: s };
        }
        setSel(chosen);
        log(`Seçilen model: Qwen3.5-${chosen.llm.tier}`);

        const prog = (label: string, p: number) => { setBoot(`${label} indiriliyor… %${Math.round(p * 100)}`); setBootPct(p); };
        const wPath = await ensureWhisper(chosen.whisper, prog);

        let spec: LlmSpec | null = chosen.llm;
        while (spec) {
          try {
            const path = await ensureLlm(spec, prog);
            setBootPct(0); setBoot(`Qwen3.5-${spec.tier} belleğe yükleniyor…`);
            await loadLlm(path, spec.nCtx);
            break;
          } catch (e) {
            const lower = stepDown(spec.tier);
            if (!lower) throw e;
            log(`Qwen3.5-${spec.tier} yüklenemedi, ${lower.tier} deneniyor`);
            setBoot(`${spec.tier} yüklenemedi, ${lower.tier} deneniyor…`);
            spec = lower;
          }
        }
        if (!spec) throw new Error('Model yüklenemedi');
        await setSetting('llm_tier', spec.tier);
        setSel({ ...chosen, llm: spec });
        log(`Qwen3.5-${spec.tier} yüklendi`);

        setBoot('Ses tanıma yükleniyor…');
        await loadWhisper(wPath);
        log('Whisper (Türkçe ses tanıma) hazır');

        const hist = await recentMessages(1);
        if (hist.length && hist[0].role === 'assistant') setReply(hist[0].content);
        await refreshTasks();
        if (!(await hasTurkishVoice())) setReply('Telefonda Türkçe ses yüklü değil. Ayarlar > Metin okuma bölümünden Türkçe sesi indir.');
        setReady(true); setBoot('');
        log('Sistem hazır');
      } catch (e: any) {
        setBoot(`Hata: ${e?.message ?? e}`);
        log(`Hata: ${e?.message ?? e}`);
      }
    })();
  }, []);

  const respond = useCallback(async (text: string) => {
    if (!text.trim() || busy.current) return;
    busy.current = true; setHeard(text); setCore('thinking');
    try {
      await addMessage('user', text);
      const intent = parseIntent(text);
      let out: string;
      if (intent.type === 'chat') {
        log('Sohbet: yanıt üretiliyor');
        const hist: Msg[] = await recentMessages(12);
        const r = await ask(hist, (p) => setReply(p));
        out = r.text; setTps(r.tps);
        log(`Yanıt hazır${r.tps ? ` (${r.tps.toFixed(1)} tok/s)` : ''}`);
      } else {
        out = (await execute(intent)) ?? 'Anlayamadım.';
        log(`Komut: ${intent.type} → tamam`);
        refreshTasks();
      }
      setReply(out);
      await addMessage('assistant', out);
      if (voiceRef.current) { speak(out, () => setCore('speaking'), () => setCore('idle')); setCore('speaking'); }
      else setCore('idle');
    } catch (e: any) {
      setReply(`Bir sorun oluştu: ${e?.message ?? e}`); setCore('idle'); log(`Hata: ${e?.message ?? e}`);
    } finally { busy.current = false; }
  }, []);

  const onMic = useCallback(async () => {
    if (!ready) return;
    if (core === 'listening') { stopListening(); return; }
    if (core === 'speaking') { stopSpeaking(); setCore('idle'); return; }
    if (busy.current) { stopGeneration(); return; }
    setCore('listening'); log('Dinleme başladı');
    try {
      const t = await listenOnce((v) => { level.value = withTiming(v, { duration: 90 }); });
      level.value = withTiming(0, { duration: 200 });
      if (t) { log(`Algılanan: "${t}"`); await respond(t); } else { setCore('idle'); log('Ses algılanmadı'); }
    } catch (e: any) { setReply(e?.message ?? 'Mikrofon hatası'); setCore('idle'); }
  }, [ready, core, respond]);

  const open = async (app: string) => { const r = await execute({ type: 'open_app', app }); log(`Uygulama: ${app} → ${r}`); };
  const send = () => { const t = input.trim(); if (t) { setInput(''); setKbOn(false); respond(t); } };

  const accent = stateColor(core);
  const label = core === 'listening' ? 'DİNLİYORUM' : core === 'thinking' ? 'DÜŞÜNÜYORUM' : core === 'speaking' ? 'KONUŞUYORUM' : ready ? 'HAZIR' : 'BAŞLATILIYOR';
  const coreSize = Math.max(230, Math.min(width * 0.94, height - insets.top - insets.bottom - 500));
  const pct = (v?: number) => `${Math.round((v ?? 0) * 100)}%`;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <HudBackground />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 12, alignItems: 'center' }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {/* üst kartlar */}
          <View style={{ flexDirection: 'row', gap: 10, width: '100%' }}>
            <WeatherCard w={weather} />
            <DateCard />
          </View>

          {/* durum şeridi */}
          <Text style={{ color: C.sub, fontFamily: C.mono, fontSize: 9.5, letterSpacing: 1, marginTop: 8 }} numberOfLines={1}>
            <Text style={{ color: C.green }}>● </Text>ÇEVRİMDIŞI · {sel ? `QWEN3.5-${sel.llm.tier}` : 'MODEL —'} · PİL {pct(stats?.battery)}{stats?.charging ? '⚡' : ''} · RAM {pct(stats?.ram)} · DEPO {pct(stats?.storage)}
          </Text>

          {/* çekirdek */}
          <View style={{ marginTop: 2, marginBottom: -6 }}>
            <EnergyCore level={level} state={core} size={coreSize} />
          </View>
          <Text style={[{ color: accent, fontFamily: C.mono, fontSize: 11, letterSpacing: 5, fontWeight: '800', marginBottom: 8 }, glow(accent, 8)]}>{label}</Text>

          {boot ? (
            <Panel style={{ width: '100%', marginBottom: 8 }} accent={C.orange} pad={10}>
              <Text style={{ color: C.orange, fontSize: 13 }}>{boot}</Text>
              {bootPct > 0 ? <View style={{ height: 4, backgroundColor: 'rgba(255,176,32,0.2)', marginTop: 6, borderRadius: 2 }}><View style={{ width: `${Math.round(bootPct * 100)}%`, height: 4, backgroundColor: C.orange, borderRadius: 2 }} /></View> : null}
              {sel ? <Text style={{ color: C.sub, fontSize: 10, marginTop: 4 }}>{sel.reason}</Text> : null}
            </Panel>
          ) : null}

          {/* konuşma paneli */}
          <Panel style={{ width: '100%' }} pad={12}>
            {heard ? <Text style={{ color: C.sub, fontSize: 12, marginBottom: 4 }} numberOfLines={2}>SEN ▸ {heard}</Text> : null}
            <ScrollView style={{ maxHeight: 92 }} nestedScrollEnabled>
              <Text style={{ color: C.text, fontSize: 15.5, lineHeight: 21 }}><Text style={{ color: accent, fontFamily: C.mono, fontSize: 11, letterSpacing: 2 }}>JARVIS ▸ </Text>{reply}</Text>
            </ScrollView>
          </Panel>

          <MicDock state={core} level={level} onMic={onMic} onKeyboard={() => setKbOn((v) => !v)} onVoice={() => { setVoiceOn((v) => !v); stopSpeaking(); }} voiceOn={voiceOn} kbOn={kbOn} width={width - 24} />

          {kbOn ? (
            <View style={{ flexDirection: 'row', gap: 8, width: '100%', paddingBottom: insets.bottom + 8 }}>
              <TextInput autoFocus value={input} onChangeText={setInput} onSubmitEditing={send} placeholder="Komut yaz…" placeholderTextColor={C.sub} returnKeyType="send"
                style={{ flex: 1, color: C.text, borderColor: C.line, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, backgroundColor: C.panel, height: 48 }} />
              <Pressable onPress={send} style={{ width: 48, height: 48, borderRadius: 14, borderWidth: 1, borderColor: C.cyan, alignItems: 'center', justifyContent: 'center' }}><Icon name="send" size={22} color={C.cyan} /></Pressable>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', gap: 8, width: '100%', paddingBottom: insets.bottom + 10 }}>
              <Shortcut icon="image" label="GALERİ" onPress={() => open('gallery')} />
              <Shortcut icon="camera" label="KAMERA" onPress={() => open('camera')} />
              <Shortcut icon="gear" label="AYARLAR" onPress={() => open('settings')} />
              <Shortcut icon="activity" label="SİSTEM" onPress={() => { setSheet(true); refreshTasks(); }} />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <SystemSheet visible={sheet} onClose={() => setSheet(false)} stats={stats} cpu={cpu} charging={!!stats?.charging}
        model={sel ? `Qwen3.5-${sel.llm.tier} (Q4_K_M)` : '—'} tps={tps} tasks={tasks} logs={logs} topInset={insets.top} bottomInset={insets.bottom} />
    </View>
  );
}

export default function App() {
  return <SafeAreaProvider><Main /></SafeAreaProvider>;
}
