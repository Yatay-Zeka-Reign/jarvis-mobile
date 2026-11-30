import { initLlama } from 'llama.rn';
import type { Msg } from './db';

let ctx: any = null;

const SYSTEM =
  'Sen JARVIS\'sin: kullanıcının telefonunda, internetsiz çalışan Türkçe yapay zekâ asistanı. ' +
  'Kısa, net ve doğal konuş (en fazla 2-3 cümle); cevabın sesli okunacak. ' +
  'Bilmediğin şeyi uydurma, bilmediğini söyle. Markdown, madde işareti ve emoji kullanma.';

export async function loadLlm(path: string, nCtx: number) {
  await unloadLlm();
  ctx = await initLlama({ model: path, n_ctx: nCtx, n_gpu_layers: 0, use_mlock: false });
}
export async function unloadLlm() {
  if (ctx) { try { await ctx.release(); } catch {} ctx = null; }
}
export const stopGeneration = () => { try { ctx?.stopCompletion(); } catch {} };

function clean(t: string): string {
  return t.replace(/<think>[\s\S]*?<\/think>/g, '').replace(/<\/?think>/g, '').replace(/[*#`]/g, '').trim();
}

export async function ask(history: Msg[], onToken?: (partial: string) => void): Promise<{ text: string; tps: number }> {
  if (!ctx) throw new Error('Model yüklü değil');
  // SQLite hafızasından son konuşmalar (yaklaşık karakter bütçesiyle)
  const budget = ctx.model?.nCtx ? 2400 : 2400;
  let used = 0;
  const msgs: { role: string; content: string }[] = [];
  for (let i = history.length - 1; i >= 0; i--) {
    used += history[i].content.length;
    if (used > budget) break;
    msgs.unshift({ role: history[i].role, content: history[i].content });
  }
  let acc = '';
  const res = await ctx.completion(
    {
      messages: [{ role: 'system', content: SYSTEM }, ...msgs],
      n_predict: 220, temperature: 0.7, top_k: 20, top_p: 0.9, penalty_repeat: 1.1,
      enable_thinking: false,
    },
    (d: { token: string }) => { acc += d.token; onToken?.(clean(acc)); },
  );
  const text = clean(res.content ?? res.text ?? acc);
  return { text: text || 'Bunu anlayamadım, tekrar söyler misin?', tps: res.timings?.predicted_per_second ?? 0 };
}
