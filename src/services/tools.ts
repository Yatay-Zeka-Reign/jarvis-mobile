import { Linking } from 'react-native';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Notifications from 'expo-notifications';
import DeviceInfo from 'react-native-device-info';
import RNFS from 'react-native-fs';
import type { Intent } from '../logic/intent';
import { addNote, listNotes, addReminder } from './db';
import { cachedWeather, describe } from './weather';

const GB = 1024 ** 3;
const pad = (n: number) => String(n).padStart(2, '0');
const fmtTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

export async function setupNotifications() {
  await Notifications.setNotificationChannelAsync('jarvis', { name: 'JARVIS', importance: Notifications.AndroidImportance.HIGH });
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

const URLS: Record<string, string> = {
  whatsapp: 'whatsapp://send', youtube: 'vnd.youtube://', spotify: 'spotify://', instagram: 'instagram://app',
  telegram: 'tg://', maps: 'geo:0,0?q=', browser: 'https://www.google.com', contacts: 'content://contacts/people/', dialer: 'tel:',
};

async function openApp(app: string): Promise<string> {
  try {
    if (app === 'settings') {
      try { await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.SETTINGS); } catch { await Linking.openSettings(); }
    } else if (app === 'gallery') {
      await IntentLauncher.startActivityAsync('android.intent.action.MAIN', { category: 'android.intent.category.APP_GALLERY', flags: 0x10000000 });
    } else if (app === 'camera') await IntentLauncher.startActivityAsync('android.media.action.STILL_IMAGE_CAMERA');
    else if (app === 'alarms') await IntentLauncher.startActivityAsync('android.intent.action.SHOW_ALARMS');
    else if (URLS[app]) await Linking.openURL(URLS[app]);
    else return 'Bu uygulamayı henüz tanımıyorum.';
    return 'Açıyorum.';
  } catch {
    return 'Uygulamayı açamadım, cihazında yüklü olmayabilir.';
  }
}

export async function execute(intent: Intent): Promise<string | null> {
  switch (intent.type) {
    case 'alarm': {
      try {
        await IntentLauncher.startActivityAsync('android.intent.action.SET_ALARM', {
          extra: {
            'android.intent.extra.alarm.HOUR': intent.hour,
            'android.intent.extra.alarm.MINUTES': intent.minute,
            'android.intent.extra.alarm.MESSAGE': intent.label,
            'android.intent.extra.alarm.SKIP_UI': true,
          },
        });
        return `Alarm ${pad(intent.hour)}:${pad(intent.minute)} için kuruldu.`;
      } catch { return 'Alarmı kuramadım. Saat uygulaması izin vermemiş olabilir.'; }
    }
    case 'timer': {
      try {
        await IntentLauncher.startActivityAsync('android.intent.action.SET_TIMER', {
          extra: {
            'android.intent.extra.alarm.LENGTH': intent.seconds,
            'android.intent.extra.alarm.MESSAGE': intent.label,
            'android.intent.extra.alarm.SKIP_UI': true,
          },
        });
        const m = Math.floor(intent.seconds / 60), s = intent.seconds % 60;
        return `Zamanlayıcı ${m ? m + ' dakika ' : ''}${s ? s + ' saniye' : ''} için başladı.`.replace('  ', ' ');
      } catch { return 'Zamanlayıcıyı kuramadım.'; }
    }
    case 'reminder': {
      if (intent.at === null) return 'Ne zaman hatırlatayım? Örneğin "yarın saat 9\'da" ya da "20 dakika sonra" de.';
      const perm = await Notifications.requestPermissionsAsync();
      if (!perm.granted) return 'Bildirim izni olmadan hatırlatıcı kuramam.';
      const text = intent.text || 'Hatırlatma zamanı';
      const id = await Notifications.scheduleNotificationAsync({
        content: { title: 'JARVIS hatırlatma', body: text },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(intent.at), channelId: 'jarvis' },
      });
      await addReminder(text, intent.at, id);
      const d = new Date(intent.at);
      return `Tamam, ${fmtTime(d)} civarında hatırlatacağım: ${text}.`;
    }
    case 'note_add': {
      if (!intent.text) return 'Neyi not alayım?';
      await addNote(intent.text);
      return 'Not aldım.';
    }
    case 'note_list': {
      const n = await listNotes(5);
      return n.length ? 'Son notların: ' + n.map((x) => x.text).join('. ') + '.' : 'Henüz not yok.';
    }
    case 'open_app': return openApp(intent.app);
    case 'weather': {
      const w = await cachedWeather();
      if (!w) return 'Henüz hava durumu verim yok. İnternete bağlıyken bir kez güncellenir, sonra çevrimdışı da söylerim.';
      const hrs = Math.round((Date.now() - w.ts) / 3600000);
      return `${w.city} için hava ${describe(w.code)}, ${w.temp} derece.${hrs >= 2 ? ` Bu bilgi ${hrs} saat önceki son güncellemeden.` : ''}`;
    }
    case 'sysinfo': {
      const [bat, charging, total, used, fs] = await Promise.all([
        DeviceInfo.getBatteryLevel(), DeviceInfo.isBatteryCharging(), DeviceInfo.getTotalMemory(),
        DeviceInfo.getUsedMemory(), RNFS.getFSInfo(),
      ]);
      const parts = {
        battery: `Pil yüzde ${Math.round(bat * 100)}${charging ? ', şarj oluyor' : ''}.`,
        ram: `Toplam RAM ${(total / GB).toFixed(1)} GB, uygulama ${(used / GB).toFixed(1)} GB kullanıyor.`,
        storage: `Depolamada ${(fs.freeSpace / GB).toFixed(0)} GB boş, toplam ${(fs.totalSpace / GB).toFixed(0)} GB.`,
        time: new Date().toLocaleString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }),
      };
      if (intent.what === 'all') return `${parts.battery} ${parts.ram} ${parts.storage}`;
      return parts[intent.what];
    }
    default: return null;
  }
}
