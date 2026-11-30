import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { C, glow } from '../theme';
import { Gauge } from './Gauge';
import { Icon } from './Icon';
import { Panel } from './Panel';
import { LiveStats } from '../services/device';

const logColor = (l: string) => (/hata|başarısız|yüklenemedi/i.test(l) ? C.red : /komut|alarm|not|hatırlat/i.test(l) ? C.orange : /hazır|yüklendi|tamam/i.test(l) ? C.green : C.ice);

export function SystemSheet({ visible, onClose, stats, cpu, model, tps, tasks, logs, charging, topInset, bottomInset }: {
  visible: boolean; onClose: () => void; stats: LiveStats | null; cpu: number; model: string; tps: number; tasks: string[]; logs: string[]; charging: boolean; topInset: number; bottomInset: number;
}) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: 'rgba(1,5,13,0.97)', paddingTop: topInset + 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, marginBottom: 10 }}>
          <Text style={[{ color: C.cyan, fontFamily: C.mono, fontSize: 16, fontWeight: '800', letterSpacing: 4 }, glow(C.cyan, 8)]}>SİSTEM DURUMU</Text>
          <Pressable onPress={onClose} hitSlop={14}><Icon name="close" size={26} color={C.ice} /></Pressable>
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: bottomInset + 20, gap: 12 }}>
          <Panel>
            <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
              <Gauge label="CPU" value={cpu} sub="tahmini" />
              <Gauge label="RAM" value={stats?.ram ?? 0} color={C.aqua} sub="uygulama" />
              <Gauge label="DEPO" value={stats?.storage ?? 0} sub={stats ? `${stats.freeGB.toFixed(0)} GB boş` : ''} />
              <Gauge label="PİL" value={stats?.battery ?? 0} color={C.green} sub={charging ? 'şarjda' : ''} />
            </View>
          </Panel>
          <Panel title="YAPAY ZEKÂ">
            <Text style={{ color: C.text, fontFamily: C.mono, fontSize: 13 }}>Model: {model}</Text>
            <Text style={{ color: C.text, fontFamily: C.mono, fontSize: 13, marginTop: 3 }}>Hız: {tps > 0 ? `${tps.toFixed(1)} token/sn` : '—'}</Text>
            <Text style={{ color: C.green, fontFamily: C.mono, fontSize: 13, marginTop: 3 }}>Mod: ÇEVRİMDIŞI (yerel)</Text>
          </Panel>
          <Panel title="GÖREVLER">
            {tasks.length ? tasks.map((t, i) => <Text key={i} style={{ color: C.text, fontSize: 14, marginBottom: 3 }} numberOfLines={2}>{t}</Text>)
              : <Text style={{ color: C.sub, fontSize: 13 }}>Alarm, hatırlatıcı ve notların burada görünür.</Text>}
          </Panel>
          <Panel title="İŞLEM KAYITLARI">
            {logs.length ? [...logs].reverse().map((l, i) => <Text key={i} style={{ color: logColor(l), fontFamily: C.mono, fontSize: 11.5, marginBottom: 2 }}>{l}</Text>)
              : <Text style={{ color: C.sub, fontSize: 13 }}>Henüz kayıt yok.</Text>}
          </Panel>
        </ScrollView>
      </View>
    </Modal>
  );
}
