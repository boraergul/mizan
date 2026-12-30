import { appDef, appDefs, balance, cases, type AppId, type Apps, type Machine, type PartId } from './content';
import type { Param } from './game';
import { appRam, caseOf, cpuCount, cpuSpeed, crewSpeed, downloadDuration, findPart, leastRam, onFiber, passDuration, ramTotal } from './rules';

/** Bir parçanın ya da sürümün oyundaki etkisi: sayılar kurallardan gelir, metin elle yazılmaz. */
export type Effect = { key: string; params?: Record<string, Param> };

/** Kasanın döneminde görülen dosya boyu (MB); ağ kartları bununla karşılaştırılır. */
const sampleMb: Record<(typeof cases)[number]['id'], number> = { masaustu: 20, istasyon: 2000, sunucu: 10_000, kabin: 80_000 };

const layerSpeed = (m: Machine): number => cpuSpeed(m) * crewSpeed(cpuCount(m));
const allAt = (version: number): Apps => Object.fromEntries(appDefs.map((a) => [a.id, Math.min(version, a.versions.length)])) as Apps;
const lastVersion = appDef('tunel').versions.length;

/** Tünel'in yanında, geçiş uygulamalarının hepsinin açılabildiği en yüksek sürüm. */
export function fitsVersion(ram: number): number {
  let version = 0;
  while (version < lastVersion && leastRam(allAt(version + 1)) <= ram) version++;
  return version;
}
/** Tünel ve Dağıtıcı açıkken uygulamanın kaç kopyası sığar. */
export const fitsCopies = (ram: number, id: AppId, version: number): number =>
  Math.floor((ram - balance.systemRamMb - appRam('tunel', version) - appRam('dagitici', 1)) / appRam(id, version));

/** `level` takılıysa parçanın bugünkü etkisi, değilse takılınca şimdikine göre ne değişeceği. */
export function partEffect(machine: Machine, part: PartId, level = machine[part]): Effect | null {
  const found = findPart(machine, part, level);
  if (!found) return part === 'fiber' ? { key: 'machine.effect.noFiber' } : null;
  const offered = level !== machine[part];
  const place = caseOf(machine);
  if (part === 'kasa') {
    const { parts } = cases[level - 1]!;
    return { key: 'machine.effect.kasa', params: { ram: { gb: parts.bellek.at(-1)!.value }, speed: { mbps: (parts.fiber.at(-1) ?? parts.ethernet.at(-1)!).value } } };
  }
  if (part === 'anakart') return { key: place.parts.anakart.length > 1 ? 'machine.effect.anakart' : 'machine.effect.anakartTek', params: { value: found.value } };
  if (part === 'islemci') {
    const speed = layerSpeed({ ...machine, islemci: level });
    if (offered) return { key: 'machine.effect.islemciYeni', params: { times: speed / layerSpeed(machine) } };
    return speed === 1 ? { key: 'machine.effect.islemciIlk' } : { key: 'machine.effect.islemci', params: { times: speed } };
  }
  if (part === 'bellek') {
    const version = fitsVersion(found.value);
    if (version < lastVersion) return { key: 'machine.effect.bellek', params: { version: `${version}.0` } };
    return { key: 'machine.effect.bellekSon', params: { version: `${version}.0`, copies: Math.min(place.sockets, fitsCopies(found.value, 'kirici', version)) } };
  }
  if (part === 'ethernet' && onFiber(machine)) return { key: 'machine.effect.yedek' };
  const size = sampleMb[place.id];
  return { key: 'machine.effect.hat', params: { size: { gb: size }, seconds: downloadDuration(size, found.value) } };
}

/** Parçanın neden gerektiği; her kasanın her parçası için ayrı yazılmıştır. */
export const partWhy = (machine: Machine, part: PartId, level = machine[part]): string =>
  part === 'kasa' ? `why.${cases[level - 1]!.id}` : `why.${caseOf(machine).id}.${part}.${level}`;

/** Yeni sürümün bu makinede, kendi seviyesindeki bir katmanda ne kazandırdığı. */
export function versionEffect(machine: Machine, apps: Apps, id: AppId): Effect | null {
  const { passes, behind, versions } = appDef(id);
  const next = apps[id] + 1;
  if (apps[id] === 0 || passes.length === 0 || next > versions.length) return null;
  const seconds = (version: number) => passDuration({ type: passes[0]!, level: next, port: 0, gates: 1 }, version - behind, layerSpeed(machine));
  return {
    key: 'apps.change',
    params: { layer: next, before: seconds(apps[id]), after: seconds(next), ramBefore: { gb: appRam(id, apps[id]) }, ram: { gb: appRam(id, next) }, total: { gb: ramTotal(machine) } },
  };
}
