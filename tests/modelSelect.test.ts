import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selectModel, stepDown, llmSpec } from '../src/logic/modelSelect.ts';

const base = { freeStorageGB: 50, cpuBenchMs: 100, arm64: true };

test('RAM kademeleri', () => {
  assert.equal(selectModel({ ...base, totalRamGB: 3.7 }).llm.tier, '0.8B');
  assert.equal(selectModel({ ...base, totalRamGB: 5.6 }).llm.tier, '2B');
  assert.equal(selectModel({ ...base, totalRamGB: 7.4 }).llm.tier, '4B');
  assert.equal(selectModel({ ...base, totalRamGB: 11.3 }).llm.tier, '4B');
  assert.equal(selectModel({ ...base, totalRamGB: 15.2 }).llm.tier, '9B');
});

test('depolama yetmezse kademe düşer', () => {
  const s = selectModel({ ...base, totalRamGB: 7.4, freeStorageGB: 2.5 });
  assert.equal(s.llm.tier, '2B');
  const s2 = selectModel({ ...base, totalRamGB: 7.4, freeStorageGB: 1.0 });
  assert.equal(s2.llm.tier, '0.8B');
});

test('yavaş işlemci bir kademe düşürür, arm64 değilse 0.8B', () => {
  assert.equal(selectModel({ ...base, totalRamGB: 7.4, cpuBenchMs: 900 }).llm.tier, '2B');
  assert.equal(selectModel({ ...base, totalRamGB: 11, arm64: false }).llm.tier, '0.8B');
});

test('whisper boyutu ve URL', () => {
  assert.match(selectModel({ ...base, totalRamGB: 3.7 }).whisper.file, /base/);
  assert.match(selectModel({ ...base, totalRamGB: 7.4 }).whisper.file, /small/);
  assert.equal(llmSpec('0.8B').url, 'https://huggingface.co/unsloth/Qwen3.5-0.8B-GGUF/resolve/main/Qwen3.5-0.8B-Q4_K_M.gguf');
});

test('stepDown', () => {
  assert.equal(stepDown('4B')?.tier, '2B');
  assert.equal(stepDown('0.8B'), null);
});
