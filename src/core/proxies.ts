import { balance, proxies } from './content';
import { mixed } from './order';

export type ProxyKind = keyof typeof balance.proxyKinds;
export const proxyKinds = Object.keys(balance.proxyKinds) as ProxyKind[];

/** Pazardan alınan proxy'nin iki yeri vardır. */
export const slots = [{ id: 'ozel-1', x: 20, y: 90 }, { id: 'ozel-2', x: 16, y: 10 }] as const;
export type SlotId = (typeof slots)[number]['id'];

/** Zincirin bir durağı, bugünkü hâliyle. */
export type Hop = {
  id: string;
  name: string | { key: string };
  x: number;
  y: number;
  kind: ProxyKind;
  seconds: number;
  speed: number;
  /** Pazardan alındı: yorulmaz, takip ulaşırsa kaybolur. */
  bought: boolean;
  tired: boolean;
  burned: boolean;
};
export type Network = { tired: readonly string[]; burned: string | null; bought: Partial<Record<SlotId, ProxyKind>> };

/** Şehir proxy'lerinin türleri her bölümde yeniden dağılır; her türden iki tane olur. */
export const kindsIn = (chapter: number): ProxyKind[] => mixed([...proxyKinds, ...proxyKinds], `proxy-${chapter}`);

export function hopsIn(chapter: number, { tired, burned, bought }: Network): Hop[] {
  const kinds = kindsIn(chapter);
  const city = proxies.map((p, i): Hop => {
    const { seconds, speed } = balance.proxyKinds[kinds[i]!];
    const weak = tired.includes(p.id);
    return { ...p, kind: kinds[i]!, seconds: seconds * (weak ? balance.tiredRate : 1), speed, bought: false, tired: weak, burned: burned === p.id };
  });
  const own = slots.flatMap(({ id, x, y }): Hop[] => {
    const kind = bought[id];
    if (!kind) return [];
    const { seconds, speed } = balance.proxyKinds[kind];
    return [{ id, name: { key: `proxy.${id}` }, x, y, kind, seconds, speed, bought: true, tired: false, burned: false }];
  });
  return [...city, ...own];
}

/** Takip hedeften oyuncuya yürür; bu sürede ulaştığı duraklar, ulaşma sırasıyla. */
export function reached(route: readonly Hop[], tracked: number | null): Hop[] {
  let left = tracked ?? -1;
  return [...route].reverse().filter((h) => (left -= h.seconds) > -1e-6);
}
