import { z } from 'zod';
import releasesJson from '../data/releases.json' with { type: 'json' };

const text = z.string().min(1);
/** Yenilikler, en yenisi başta. Oyunun sürümü ilk kaydın numarasıdır. */
export const releases = z
  .array(z.object({ version: z.string().regex(/^\d+\.\d+\.\d+$/), date: z.iso.date(), notes: z.array(z.tuple([text, text])).min(1) }))
  .min(1)
  .parse(releasesJson);
export const gameVersion = releases[0]!.version;

/** Yama numarası sayılmaz: yamalar kaydı değiştirmez. */
export function isNewer(version: string, than = gameVersion): boolean {
  const [a = 0, b = 0] = version.split('.').map(Number);
  const [c = 0, d = 0] = than.split('.').map(Number);
  return a > c || (a === c && b > d);
}
