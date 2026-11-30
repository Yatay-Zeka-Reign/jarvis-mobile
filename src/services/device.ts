import DeviceInfo from 'react-native-device-info';
import RNFS from 'react-native-fs';
import type { DeviceProfile } from '../logic/modelSelect';

const GB = 1024 ** 3;

/** Kısa bir saf-JS döngü süresi (ms) — kabaca işlemci hızı göstergesi */
function cpuBench(): number {
  const t0 = Date.now();
  let x = 0;
  for (let i = 1; i < 3_000_000; i++) x += Math.sqrt(i) * Math.sin(i);
  if (x === 42) console.log(x); // optimizasyonu engelle
  return Date.now() - t0;
}

export async function getProfile(): Promise<DeviceProfile> {
  const [total, free, abis] = await Promise.all([
    DeviceInfo.getTotalMemory(),
    DeviceInfo.getFreeDiskStorage(),
    DeviceInfo.supportedAbis(),
  ]);
  return {
    totalRamGB: total / GB,
    freeStorageGB: free / GB,
    cpuBenchMs: cpuBench(),
    arm64: abis.some((a) => a.includes('arm64')),
  };
}

export interface LiveStats { ram: number; storage: number; battery: number; charging: boolean; freeGB: number; totalGB: number }
export async function getLiveStats(): Promise<LiveStats> {
  const [total, used, fs, bat, charging] = await Promise.all([
    DeviceInfo.getTotalMemory(), DeviceInfo.getUsedMemory(), RNFS.getFSInfo(), DeviceInfo.getBatteryLevel(), DeviceInfo.isBatteryCharging(),
  ]);
  return {
    ram: Math.min(1, used / total),
    storage: 1 - fs.freeSpace / fs.totalSpace,
    battery: Math.max(0, bat),
    charging,
    freeGB: fs.freeSpace / GB,
    totalGB: fs.totalSpace / GB,
  };
}
