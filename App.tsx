import React, { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, SafeAreaView, ScrollView, StatusBar, Text, TextInput, View } from 'react-native';
import { useSharedValue, withTiming } from 'react-native-reanimated';
import { EnergyCore, CoreState } from './src/components/EnergyCore';
import { Gauge } from './src/components/Gauge';
import { Panel } from './src/components/Panel';
import { C } from './src/theme';
import { parseIntent } from './src/logic/intent';
import { selectModel, stepDown, Selection, LlmSpec } from './src/logic/modelSelect';
import { getProfile, getLiveStats, LiveStats } from './src/services/device';
import { ensureLlm, ensureWhisper } from './src/services/modelManager';
import { loadLlm, ask, stopGeneration } from './src/services/llm';
import { loadWhisper, listenOnce, stopListening } from './src/services/stt';
import { speak, stopSpeaking, hasTurkishVoice } from './src/services/tts';
import { execute, setupNotifications } from './src/services/tools';
import { addMessage, recentMessages, listNotes, upcomingReminders, getSetting, setSetting, Msg } from './src/services/db';

const greeting = () => {
  const h = new Date().getHours();
  return h < 6 ? 'İyi geceler!' : h < 12 ? 'Günaydın!' : h < 18 ? 'İyi günler!' : 'İyi akşamlar!';
};

export default function App() {
  const level = useSharedValue(0);
  const [core, setCore] = useState<CoreState>('idle');
  const [boot, setBoot] = useState('Cihaz analiz ediliyor…');
  const [ready, setReady] = useState(false);
  const [sel, setSel] = useState<Selection | null>(null);
  const [reply, setReply] = useState(greeting());
  const [heard, setHeard] = useState('');
  const [input, setInput] = useState('');
  const [voiceOn, setVoiceOn] = useState(true);
  const [stats, setStats] = useState<LiveStats | null>(null);
  const [cpu, setCpu] = useState(0.1);
  const [tps, setTps] = useState(0);
  const [tasks, setTasks] = useState<string[]>([]);
  const busy = useRef(false);
  const voiceRef = useRef(true);
  voiceRef.current = voiceOn;

  const refreshTasks = useCallback(async () => {
    const [r, n] = await Promise.all([upcomingReminders(3), listNotes(3)]);
    setTasks([
      ...r.map((x) => `⏰ ${new Date(x.at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}  ${x.text}`),
      ...n.map((x) => `📝 ${x.text}`),
    ]);
  }, []);

  // --- canlı sistem göstergeleri (CPU = JS iş parçacığı yükü tahmini; sistem CPU'su değildir)
  useEffect(() => {
    let last = Date.now();
    const lagTimer = setInterval(() => {
      const now = Date.now(); const lag = Math.max(0, now - last - 500); last = now;
      setCpu(Math.min(1, (busy.current ? 0.55 : 0.08) + lag / 300));
    }, 500);
    const statTimer = setInterval(() => { getLiveStats().then(setStats).catch(() => {}); }, 3000);
    getLiveStats().then(setStats).catch(() => {});
    return () => { clearInterval(lagTimer); clearInterval(statTimer); };
  }, []);

  // --- açılış: analiz → model seç → indir → yükle
  useEffect(() => {
    (async () => {
      try {
        await setupNotifications();
        const profile = await getProfile();
        let chosen = selectModel(profile);
        const saved = await getSetting('llm_tier');
        if (saved && saved !== chosen.llm.tier) {
          // daha önce düşürülmüş (yükleme hatası) kademe varsa onu koru
          let s: LlmSpec | null = chosen.llm;
          while (s && s.tier !== saved) s = stepDown(s.tier);
          if (s) chosen = { ...chosen, llm: s };
        }
        setSel(chosen);

        const prog = (label: string, p: number) => setBoot(`${label} indiriliyor… %${Math.round(p * 100)}`);
        const wPath = await ensureWhisper(chosen.whisper, prog);

        let spec: LlmSpec | null = chosen.llm;
        while (spec) {
          try {
            const path = await ensureLlm(spec, prog);
            setBoot(`Qwen3.5-${spec.tier} belleğe yükleniyor…`);
            await loadLlm(path, spec.nCtx);
            break;
          } catch (e) {
            const lower = stepDown(spec.tier);
            if (!lower) throw e;
            setBoot(`${spec.tier} yüklenemedi, ${lower.tier} deneniyor…`);
            spec = lower;
          }
        }
        if (!spec) throw new Error('Model yüklenemedi');
        await setSetting('llm_tier', spec.tier);
        setSel({ ...chosen, llm: spec });

        setBoot('Ses tanıma yükleniyor…');
        await loadWhisper(wPath);

        const hist = await recentMessages(1);
        if (hist.length) setReply(hist[0].role === 'assistant' ? hist[0].content : greeting());
        await refreshTasks();
        if (!(await hasTurkishVoice())) setReply('Telefonda Türkçe ses yüklü değil. Ayarlar > Metin okuma bölümünden Türkçe sesi indir.');
        setReady(true);
        setBoot('');
      } catch (e: any) {
        setBoot(`Hata: ${e?.message ?? e}`);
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
        const hist: Msg[] = await recentMessages(12);
        const r = await ask(hist, (p) => setReply(p));
        out = r.text; setTps(r.tps);
      } else {
        out = (await execute(intent)) ?? 'Anlayamadım.';
        refreshTasks();
      }
      setReply(out);
      await addMessage('assistant', out);
      if (voiceRef.current) {
        speak(out, () => setCore('speaking'), () => setCore('idle'));
        setCore('speaking');
      } else setCore('idle');
    } catch (e: any) {
      setReply(`Bir sorun oluştu: ${e?.message ?? e}`); setCore('idle');
    } finally { busy.current = false; }
  }, []);

  const onMic = useCallback(async () => {
    if (!ready) return;
    if (core === 'listening') { stopListening(); return; }
    if (core === 'speaking') { stopSpeaking(); setCore('idle'); return; }
    if (busy.current) { stopGeneration(); return; }
    setCore('listening');
    try {
      const t = await listenOnce((v) => { level.value = withTiming(v, { duration: 90 }); });
      level.value = withTiming(0, { duration: 200 });
      if (t) await respond(t); else setCore('idle');
    } catch (e: any) { setReply(e?.message ?? 'Mikrofon hatası'); setCore('idle'); }
  }, [ready, core, respond]);

  const label = core === 'listening' ? 'DİNLİYORUM' : core === 'thinking' ? 'DÜŞÜNÜYORUM' : core === 'speaking' ? 'KONUŞUYORUM' : ready ? 'HAZIR' : 'BAŞLATILIYOR';
  const accent = core === 'thinking' ? C.orange : core === 'listening' ? C.green : C.cyan;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 8 }} keyboardShouldPersistTaps="handled">
          {/* üst şerit */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: C.cyan, fontSize: 22, fontWeight: '900', letterSpacing: 6 }}>J.A.R.V.I.S</Text>
            <Pressable onPress={() => setVoiceOn((v) => !v)}>
              <Panel accent={voiceOn ? C.line : C.red} style={{ paddingVertical: 4, paddingHorizontal: 10 }}>
                <Text style={{ color: voiceOn ? C.cyan : C.red, fontSize: 10, fontWeight: '800', letterSpacing: 1 }}>SES {voiceOn ? 'AÇIK' : 'KAPALI'}</Text>
              </Panel>
            </Pressable>
          </View>
          <Text style={{ color: C.sub, fontSize: 10, letterSpacing: 2, marginTop: 2 }}>
            ÇEVRİMDIŞI · {sel ? `QWEN3.5-${sel.llm.tier}` : '—'}{tps > 0 ? ` · ${tps.toFixed(1)} tok/s` : ''}
          </Text>

          {/* göstergeler */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginTop: 14 }}>
            <Gauge label="CPU" value={cpu} />
            <Gauge label="RAM" value={stats?.ram ?? 0} color={C.orange} />
            <Gauge label="DEPO" value={stats?.storage ?? 0} />
            <Gauge label="PİL" value={stats?.battery ?? 0} color={C.green} />
          </View>

          {/* enerji çekirdeği + mikrofon */}
          <View style={{ alignItems: 'center', marginTop: 6 }}>
            <EnergyCore level={level} state={core} />
            <Pressable
              onPress={onMic}
              style={{ position: 'absolute', top: 95, width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff', backgroundColor: 'rgba(3,11,22,0.55)' }}
            >
              <Text style={{ fontSize: 26 }}>{core === 'listening' ? '■' : '🎙'}</Text>
            </Pressable>
            <Text style={{ color: accent, fontSize: 11, letterSpacing: 4, fontWeight: '800', marginTop: -6 }}>{label}</Text>
          </View>

          {boot ? (
            <Panel style={{ marginTop: 12 }} accent={C.orange}><Text style={{ color: C.orange, fontSize: 13 }}>{boot}</Text>
              {sel ? <Text style={{ color: C.sub, fontSize: 10, marginTop: 4 }}>{sel.reason}</Text> : null}
            </Panel>
          ) : null}

          {/* konuşma */}
          <Panel style={{ marginTop: 12 }}>
            {heard ? <Text style={{ color: C.sub, fontSize: 12, marginBottom: 6 }}>Sen: {heard}</Text> : null}
            <Text style={{ color: C.text, fontSize: 16, lineHeight: 22 }}>{reply}</Text>
          </Panel>

          <Panel title="GÖREVLER" style={{ marginTop: 10 }}>
            {tasks.length ? tasks.map((t, i) => <Text key={i} style={{ color: C.text, fontSize: 13, marginBottom: 2 }} numberOfLines={1}>{t}</Text>)
              : <Text style={{ color: C.sub, fontSize: 12 }}>Alarm, hatırlatıcı ve notların burada görünür.</Text>}
          </Panel>
        </ScrollView>

        {/* yazılı giriş */}
        <View style={{ flexDirection: 'row', padding: 10, gap: 8 }}>
          <TextInput
            value={input} onChangeText={setInput} placeholder="Yaz veya mikrofona dokun…" placeholderTextColor={C.sub}
            onSubmitEditing={() => { respond(input); setInput(''); }}
            style={{ flex: 1, color: C.text, borderColor: C.line, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, backgroundColor: C.panel }}
          />
          <Pressable onPress={() => { respond(input); setInput(''); }} style={{ justifyContent: 'center', paddingHorizontal: 16, borderRadius: 12, borderColor: C.cyan, borderWidth: 1 }}>
            <Text style={{ color: C.cyan, fontWeight: '800' }}>GÖNDER</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
