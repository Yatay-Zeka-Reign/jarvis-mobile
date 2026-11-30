export type Tier = '0.8B' | '2B' | '4B' | '9B';

export interface DeviceProfile {
  totalRamGB: number;
  freeStorageGB: number;
  /** JS mikro-benchmark süresi (ms). Küçük = hızlı. null = ölçülemedi */
  cpuBenchMs: number | null;
  arm64: boolean;
}

export interface LlmSpec { tier: Tier; repo: string; file: string; url: string; sizeGB: number; nCtx: number }
export interface WhisperSpec { file: string; url: string; sizeGB: number }
export interface Selection {
  llm: LlmSpec;
  whisper: WhisperSpec;
  reason: string;
}

const TIERS: Tier[] = ['0.8B', '2B', '4B', '9B'];
// Q4_K_M boyutları: 0.8B doğrulandı (533 MB); diğerleri yaklaşık değerdir.
const SIZE_GB: Record<Tier, number> = { '0.8B': 0.53, '2B': 1.3, '4B': 2.7, '9B': 5.7 };

export function llmSpec(tier: Tier): LlmSpec {
  const repo = `unsloth/Qwen3.5-${tier}-GGUF`;
  const file = `Qwen3.5-${tier}-Q4_K_M.gguf`;
  return {
    tier, repo, file,
    url: `https://huggingface.co/${repo}/resolve/main/${file}`,
    sizeGB: SIZE_GB[tier],
    nCtx: tier === '0.8B' || tier === '2B' ? 2048 : 4096,
  };
}

const WHISPER_BASE: WhisperSpec = {
  file: 'ggml-base-q5_1.bin',
  url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base-q5_1.bin',
  sizeGB: 0.06,
};
const WHISPER_SMALL: WhisperSpec = {
  file: 'ggml-small-q5_1.bin',
  url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small-q5_1.bin',
  sizeGB: 0.19,
};

/** Cihazın bildirdiği toplam RAM'e göre en büyük güvenli kademe (4/6/8/12/16 GB telefonlar ~3.7/5.6/7.4/11.3/15 bildirir) */
export function tierByRam(totalRamGB: number): number {
  if (totalRamGB < 4.5) return 0;
  if (totalRamGB < 7) return 1;
  if (totalRamGB < 14) return 2;
  return 3;
}

export function selectModel(p: DeviceProfile): Selection {
  let idx = tierByRam(p.totalRamGB);
  const notes: string[] = [`RAM ${p.totalRamGB.toFixed(1)} GB → ${TIERS[idx]}`];

  if (!p.arm64) { idx = 0; notes.push('arm64 değil → 0.8B'); }
  if (p.cpuBenchMs !== null && p.cpuBenchMs > 400 && idx > 0) {
    idx -= 1; notes.push('işlemci yavaş → bir kademe düşürüldü');
  }

  const needs = (i: number) => {
    const w = i === 0 ? WHISPER_BASE : WHISPER_SMALL;
    return (SIZE_GB[TIERS[i]] + w.sizeGB) * 1.2 + 0.5; // %20 pay + 0.5 GB boş yer
  };
  while (idx > 0 && p.freeStorageGB < needs(idx)) {
    idx -= 1; notes.push(`depolama yetersiz → ${TIERS[idx]}`);
  }

  return {
    llm: llmSpec(TIERS[idx]),
    whisper: idx === 0 ? WHISPER_BASE : WHISPER_SMALL,
    reason: notes.join('; '),
  };
}

/** Yükleme başarısız olursa (bellek yetmedi vb.) bir alt kademe. Yoksa null. */
export function stepDown(tier: Tier): LlmSpec | null {
  const i = TIERS.indexOf(tier);
  return i > 0 ? llmSpec(TIERS[i - 1]) : null;
}
