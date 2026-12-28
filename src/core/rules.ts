import {
  appDef,
  appDefs,
  balance,
  hardware,
  proxies,
  type AppId,
  type Apps,
  type Layer,
  type LayerType,
  type Machine,
  type PartId,
} from './content';

/** Uygulamanın ve katmanın gücü aynı eğriyi izler. */
export function powerAt(level: number): number {
  return balance.appPowerBase * balance.appPowerGrowth ** (level - 1);
}

export function partAt(part: PartId, level: number) {
  const found = hardware[part][level - 1];
  if (!found) throw new Error(`Parça verisi yok: ${part} ${level}`);
  return found;
}

export const cpuGhz = (m: Machine): number => partAt('islemci', m.islemci).value;
export const cpuSpeed = (m: Machine): number => cpuGhz(m) / partAt('islemci', 1).value;
export const ramTotal = (m: Machine): number => partAt('bellek', m.bellek).value;
export const netMbps = (m: Machine): number => partAt('ethernet', m.ethernet).value;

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

/** İşlemci hızı, katmanı geçme süresini kısaltır. */
export function passDuration(layer: Layer, appLevel: number, speed: number): number {
  return ((powerAt(layer.level) / powerAt(appLevel)) * balance.passSeconds) / speed;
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

export type Offer = { level: number; price: number; blockedBy: 'board' | null };

/** Bir sonraki parça; en üst seviyedeyse null. */
export function nextPart(machine: Machine, part: PartId): Offer | null {
  const level = machine[part] + 1;
  const next = hardware[part][level - 1];
  if (!next) return null;
  const fits = part === 'anakart' || level <= partAt('anakart', machine.anakart).value;
  return { level, price: next.price, blockedBy: fits ? null : 'board' };
}

export function nextVersion(apps: Apps, id: AppId): { level: number; price: number; ramMb: number } | null {
  const next = appDef(id).versions[apps[id]];
  return next ? { level: apps[id] + 1, ...next } : null;
}
