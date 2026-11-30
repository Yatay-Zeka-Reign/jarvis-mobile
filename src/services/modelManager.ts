import RNFS from 'react-native-fs';
import type { LlmSpec, WhisperSpec } from '../logic/modelSelect';

const DIR = `${RNFS.DocumentDirectoryPath}/models`;

export type Progress = (label: string, pct: number) => void;

async function ensureFile(url: string, file: string, label: string, onProgress: Progress): Promise<string> {
  await RNFS.mkdir(DIR);
  const dest = `${DIR}/${file}`;
  if (await RNFS.exists(dest)) return dest;

  const tmp = `${dest}.part`;
  if (await RNFS.exists(tmp)) await RNFS.unlink(tmp);
  const job = RNFS.downloadFile({
    fromUrl: url, toFile: tmp, background: true, progressInterval: 500, progressDivider: 1,
    progress: (r) => onProgress(label, r.contentLength > 0 ? r.bytesWritten / r.contentLength : 0),
  });
  const res = await job.promise;
  if (res.statusCode !== 200) {
    if (await RNFS.exists(tmp)) await RNFS.unlink(tmp);
    throw new Error(`${label} indirilemedi (HTTP ${res.statusCode}). İnternete bağlı olduğundan emin ol.`);
  }
  await RNFS.moveFile(tmp, dest);
  return dest;
}

export const ensureLlm = (s: LlmSpec, p: Progress) => ensureFile(s.url, s.file, `Qwen3.5-${s.tier}`, p);
export const ensureWhisper = (s: WhisperSpec, p: Progress) => ensureFile(s.url, s.file, 'Whisper (Türkçe ses)', p);
export async function deleteLlm(s: LlmSpec) {
  const f = `${DIR}/${s.file}`;
  if (await RNFS.exists(f)) await RNFS.unlink(f);
}
