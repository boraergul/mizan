import {
  appDef,
  appDefs,
  balance,
  cases,
  proxies,
  type AppId,
  type Apps,
  type Case,
  type Layer,
  type LayerType,
  type Machine,
  type PartId,
} from './content';

/** Uygulamanın ve katmanın gücü aynı eğriyi izler. */
export function powerAt(level: number): number {
  return balance.appPowerBase * balance.appPowerGrowth ** (level - 1);
}

export const caseOf = (m: Machine): Case => {
  const found = cases[m.kasa - 1];
  if (!found) throw new Error(`Makine verisi yok: ${m.kasa}`);
  return found;
};
type Spec = { name: string; price: number; value: number; count: number };
/** Parçanın o seviyedeki hâli; fiber takılı değilse ya da öyle bir seviye yoksa null. */
export function findPart(machine: Machine, part: PartId, level = machine[part]): Spec | null {
  if (part === 'kasa') {
    const c = cases[level - 1];
    return c ? { name: c.name, price: c.price, value: c.sockets, count: c.slots } : null;
  }
  return caseOf(machine).parts[part][level - 1] ?? null;
}
export function partAt(machine: Machine, part: PartId, level = machine[part]): Spec {
  const found = findPart(machine, part, level);
  if (!found) throw new Error(`Parça verisi yok: ${part} ${level}`);
  return found;
}
/** Kasa, içindeki ücretsiz parçalarla gelir. */
export function newMachine(kasa: number): Machine {
  const { parts } = cases[kasa - 1]!;
  return { kasa, anakart: 1, islemci: 1, bellek: 1, ethernet: 1, fiber: parts.fiber[0]?.price === 0 ? 1 : 0 };
}

const BASE_GHZ = cases[0]!.parts.islemci[0]!.value;
export const cpuCount = (m: Machine): number => partAt(m, 'islemci').count;
export const cpuGhz = (m: Machine): number => partAt(m, 'islemci').value;
export const cpuSpeed = (m: Machine): number => cpuGhz(m) / BASE_GHZ;
export const ramTotal = (m: Machine): number => partAt(m, 'bellek').value;
/** Dosyalar takılı en hızlı karttan iner. */
export const netMbps = (m: Machine): number => Math.max(partAt(m, 'ethernet').value, findPart(m, 'fiber')?.value ?? 0);
export const onFiber = (m: Machine): boolean => (findPart(m, 'fiber')?.value ?? 0) > partAt(m, 'ethernet').value;

/** `cpus` işlemcinin aynı işteki hızı, tek işlemciye göre. Bir işe düşen pay kesirli olabilir. */
export const crewSpeed = (cpus: number): number => 1 + balance.crewGain * (cpus - 1);
/** Aynı anda yürüyen `jobs` işin gürültüsü, tek işe göre. */
export const crewNoise = (jobs: number): number => 1 + balance.crewNoise * (jobs - 1);

export function appFor(type: LayerType): AppId {
  const def = appDefs.find((a) => a.passes.includes(type) && !a.faction);
  if (!def) throw new Error(`Bu katmanı geçen uygulama yok: ${type}`);
  return def.id;
}

export function appRam(id: AppId, level: number): number {
  return appDef(id).versions[Math.max(0, level - 1)]?.ramMb ?? 0;
}

/** Zincir, eklenen her sunucu için bellek kullanır. */
export const routeRam = (route: readonly string[], apps: Apps): number => route.length * appRam('zincir', apps.zincir);

export function ramUsed(running: readonly AppId[], apps: Apps, route: readonly string[] = []): number {
  return running.reduce((sum, id) => sum + appRam(id, apps[id]), balance.systemRamMb + routeRam(route, apps));
}

/** Tünel açıkken en büyük geçiş uygulamasını çalıştırmaya yeten bellek; altına inilirse oyuncu hiçbir işi bitiremez. */
export function leastRam(apps: Apps): number {
  const others = appDefs.filter((a) => a.passes.length > 0 && a.id !== 'tunel' && !a.faction).map((a) => appRam(a.id, apps[a.id]));
  return balance.systemRamMb + appRam('tunel', apps.tunel) + Math.max(...others);
}
/** Yazılınca belleğe sığmayacak sürüm satılmaz. */
export const tooBig = (machine: Machine, apps: Apps, id: AppId, level: number): boolean =>
  appDef(id).passes.length > 0 && leastRam({ ...apps, [id]: level }) > ramTotal(machine);

/** İşlemci hızı, katmanı geçme süresini kısaltır. */
export function passDuration(layer: Layer, appLevel: number, speed: number): number {
  const load = balance.layerLoad[layer.level - 1] ?? balance.layerLoad.at(-1)!;
  return ((powerAt(layer.level) / powerAt(appLevel)) * balance.passSeconds * load) / speed;
}

/** Bağlantı hızı megabit, dosya boyutu megabayttır. */
export function downloadDuration(sizeMb: number, mbps: number): number {
  return (sizeMb * 8) / mbps;
}

/** Takibin hedeften oyuncuya ulaşması için geçen süre. */
export function trackSeconds(route: readonly string[]): number {
  return proxies
    .filter((p) => route.includes(p.id))
    .reduce((sum, p) => sum + p.seconds, balance.homeTrackSeconds);
}

/** Uzun zincir indirmeyi yavaşlatır. */
export const routeMbps = (machine: Machine, route: readonly string[]): number =>
  netMbps(machine) * balance.hopSpeed ** route.length;

/** `price` ödenecek tutardır; kasada eskinin geri alım bedeli (`trade`) düşülmüştür. */
export type Offer = { level: number; price: number; trade: number; blockedBy: 'board' | 'level' | null };

/** Eski makinenin geri alım bedeli. */
export function tradeIn(machine: Machine): number {
  const { parts, price } = caseOf(machine);
  const spent = (Object.keys(parts) as (keyof typeof parts)[]).reduce(
    (sum, id) => sum + parts[id].slice(0, machine[id]).reduce((all, p) => all + p.price, 0),
    price,
  );
  return Math.round(spent * balance.tradeRate);
}

/** Bir sonraki parça; en üst seviyedeyse null. `playerLevel` yalnızca kasaya bakar. */
export function nextPart(machine: Machine, part: PartId, playerLevel = Infinity): Offer | null {
  const level = machine[part] + 1;
  const next = findPart(machine, part, level);
  if (!next) return null;
  if (part === 'kasa') {
    // Eski makine yenisinin en çok yarısını öder; yükseltme hiçbir zaman bedava olmaz.
    const trade = Math.min(tradeIn(machine), Math.round(next.price / 2));
    return { level, price: next.price - trade, trade, blockedBy: cases[level - 1]!.level > playerLevel ? 'level' : null };
  }
  const fits = part === 'anakart' || level <= partAt(machine, 'anakart').value;
  return { level, price: next.price, trade: 0, blockedBy: fits ? null : 'board' };
}

export function nextVersion(apps: Apps, id: AppId): { level: number; price: number; ramMb: number } | null {
  const next = appDef(id).versions[apps[id]];
  return next ? { level: apps[id] + 1, ...next } : null;
}
