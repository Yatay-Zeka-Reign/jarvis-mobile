import { PermissionsAndroid } from 'react-native';
import LiveAudioStream from 'react-native-live-audio-stream';
import RNFS from 'react-native-fs';
import { Buffer } from 'buffer';
import { initWhisper } from 'whisper.rn';

let wctx: any = null;
let onChunk: ((b64: string) => void) | null = null;
let abort: (() => void) | null = null;
let inited = false;

export async function loadWhisper(path: string) {
  wctx = await initWhisper({ filePath: path });
}

function wav(pcm: Buffer): Buffer {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8); h.write('fmt ', 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(16000, 24); h.writeUInt32LE(32000, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

export const stopListening = () => abort?.();

/** Konuşma bitince (sessizlikte) metni döndürür. onLevel: 0..1 ses seviyesi (animasyon için) */
export async function listenOnce(onLevel: (v: number) => void): Promise<string> {
  const perm = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
  if (perm !== 'granted') throw new Error('Mikrofon izni verilmedi');
  if (!wctx) throw new Error('Ses tanıma modeli yüklü değil');

  if (!inited) {
    LiveAudioStream.init({ sampleRate: 16000, channels: 1, bitsPerSample: 16, audioSource: 6, bufferSize: 4096, wavFile: 'jarvis.wav' });
    LiveAudioStream.on('data', (b64: string) => onChunk?.(b64));
    inited = true;
  }

  const pcm: Buffer[] = [];
  const t0 = Date.now();
  let n = 0, noise = 0, speech = false, lastVoice = t0, finished = false;

  return new Promise<string>((resolve, reject) => {
    const finish = async (discard = false) => {
      if (finished) return;
      finished = true; onChunk = null; abort = null;
      LiveAudioStream.stop(); onLevel(0);
      if (discard || !speech) return resolve('');
      try {
        const path = `${RNFS.CachesDirectoryPath}/utt.wav`;
        await RNFS.writeFile(path, wav(Buffer.concat(pcm)).toString('base64'), 'base64');
        const { promise } = wctx.transcribe(path, { language: 'tr', maxThreads: 4 });
        const { result } = await promise;
        resolve(String(result ?? '').replace(/\[[^\]]*\]|\([^)]*\)/g, '').trim());
      } catch (e) { reject(e); }
    };
    abort = () => finish(true);
    onChunk = (b64) => {
      const buf = Buffer.from(b64, 'base64');
      pcm.push(buf);
      let sum = 0; const len = buf.length >> 1;
      for (let i = 0; i < len; i++) { const s = buf.readInt16LE(i * 2) / 32768; sum += s * s; }
      const rms = Math.sqrt(sum / Math.max(1, len));
      onLevel(Math.min(1, rms * 6));
      n++;
      if (n <= 4) { noise += rms / 4; return; }          // ilk ~0.5 sn ortam gürültüsü
      const thr = Math.max(0.015, noise * 2.5);
      const now = Date.now();
      if (rms > thr) { speech = true; lastVoice = now; }
      if (speech && now - lastVoice > 1100) finish();
      else if (!speech && now - t0 > 6000) finish();
      else if (now - t0 > 15000) finish();
    };
    LiveAudioStream.start();
  });
}
