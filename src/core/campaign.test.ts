import { describe, expect, it } from 'vitest';
import { appDefs, missions, type AppId } from './content';
import { affinity, currentMission, isInvited, levelOf, newGame, nextStep, openMissions, orderOf, reduce, saleOf, withGifts, type Action, type GameState } from './game';
import { appsOf, doneBefore, perfect, perfectFrom, play, rich, tick, topMachine } from './testkit';

const apps = Object.fromEntries(appDefs.map((a) => [a.id, a.faction ? 0 : a.versions.length])) as GameState['apps'];
const machine = topMachine(4);
const kit = { apps, machine, running: ['kilif', 'susturucu'] as AppId[] };
const go = (mission: string): Action[] => [{ type: 'accept', mission }, { type: 'scan' }, { type: 'connect' }];
const at = (mission: string, over: Partial<GameState> = {}) => rich({ ...kit, completed: doneBefore(mission), ...over });
const pass = (app: AppId): Action[] => [{ type: 'run', app }, tick(8)];
const lastKeys = (s: GameState, a: Action) => reduce(s, a).events.map((e) => e.key);

describe('WAF', () => {
  it('tanıdığı biçimdeki parola denemesini durdurur, tanımadığını geçirir', () => {
    // Parola denemesi bu hedefte kimlik katmanında, üçüncü sıradadır.
    const s = play([...go('muzayede'), ...pass('tunel'), ...pass('temizleyici')], at('muzayede')).state;
    expect(lastKeys(s, { type: 'run', app: 'kirici' })).toEqual(['event.waf']);
    const wrong = play([{ type: 'run', app: 'kirici' }], s).state;
    expect(wrong.session).toMatchObject({ passed: 2, task: null, trace: { waf: 6 } });
    const right = play([{ type: 'run', app: 'cevirici' }, { type: 'format', format: 'hex' }, { type: 'run', app: 'kirici' }], s);
    expect(right.keys).toEqual(['event.started.kirici']);
  });
});

describe('SIEM', () => {
  it('12 saniye dolmadan geçilen ikinci katmanı birleştirir; beklemek ya da Geciktirici önler', () => {
    const second = appsOf('alarm')[1]!;
    const s = play([...go('alarm'), { type: 'run', app: 'tunel' }], at('alarm')).state;
    const passed = play([tick(s.session!.task!.remaining)], s).state;
    expect(nextStep(passed)).toBe('siem');
    expect(lastKeys(passed, { type: 'run', app: second })).toEqual(['event.siem', `event.started.${second}`]);
    expect(play([tick(12.1), { type: 'run', app: second }], passed).keys).toEqual([`event.started.${second}`]);
    expect(play([{ type: 'run', app: 'geciktirici' }, { type: 'run', app: second }], passed).keys).toEqual([`event.started.${second}`]);
  });
});

describe('ara makine', () => {
  const [, second, third] = appsOf('aramakine');
  const front = () => play([...go('aramakine'), ...pass('tunel'), ...pass(second!)], at('aramakine')).state;
  it('dosyaları okunur, atlamadan sonraki katman geçilmez, yanlış makine iz bırakır', () => {
    const s = front();
    expect(nextStep(s)).toBe('jump');
    expect(play([{ type: 'read', file: 'ag-notu.txt' }], s).keys).toEqual(['file.aramakine.ag-notu.txt']);
    expect(play([{ type: 'read', file: 'sayac.txt' }], s).keys).toEqual(['error.noFile']);
    expect(play([{ type: 'run', app: third! }], s).keys).toEqual(['error.jumpFirst']);
    expect(play([{ type: 'jump', host: 'ic-kat4' }], s).state.session).toMatchObject({ hopped: false, trace: { hop: 10 } });
    const on = play([{ type: 'jump', host: 'ic-yazici' }, { type: 'run', app: third! }], s);
    expect(on.keys).toEqual([`event.started.${third}`]);
  });
});

describe('Bekçi', () => {
  it('son hikâye işinde kullanılanları tanır, iki imza yenilenir', () => {
    const before = perfect('hastane', kit);
    const done = { ...play([{ type: 'disconnect' }], before).state, report: null };
    expect(done.lastApps).toEqual(appsOf('hastane'));
    const s = play([{ type: 'accept', mission: 'tanisma' }, { type: 'renew', app: 'kirici' }, { type: 'renew', app: 'cozucu' }], done).state;
    expect(lastKeys(s, { type: 'renew', app: 'tunel' })).toEqual(['error.noRenewals']);
    expect(play([{ type: 'scan' }, { type: 'connect' }], s).state.session?.known).toEqual(appsOf('hastane').filter((id) => id !== 'kirici' && id !== 'cozucu'));
  });
});

describe('seçimler ve topluluklar', () => {
  const choose = (id: string, option: string, s: GameState) => {
    const end = play([{ type: 'disconnect' }], perfectFrom(s, id)).state;
    expect(lastKeys(end, { type: 'closeReport' })).toEqual(['error.choose']);
    return play([{ type: 'choose', option }, { type: 'closeReport' }], end);
  };
  it('iki seçim davet getirir; üye özel görev alır, ikincisi uygulama kazandırır', () => {
    let s = choose('ambar', 'bildir', at('ambar')).state;
    expect(affinity(s, 'acikkapi')).toBe(1);
    expect(lastKeys(s, { type: 'join', faction: 'acikkapi' })).toEqual(['error.notInvited']);
    s = choose('ruhsat', 'esnaf', { ...s, completed: doneBefore('ruhsat') }).state;
    expect(isInvited(s, 'acikkapi')).toBe(true);
    s = play([{ type: 'join', faction: 'acikkapi' }], s).state;
    expect(openMissions(s).some((m) => m.id === 'ak1')).toBe(true);
    s = { ...s, completed: [...doneBefore('avukat'), 'ak1'] };
    const end = play([{ type: 'disconnect' }], perfectFrom(s, 'ak2')).state;
    expect(end.report).toMatchObject({ credits: 240, gained: ['sessizkirici'], levelUp: null });
    expect(end.apps.sessizkirici).toBe(3);
  });
  it('topluluk yalnızca bölüm başında değişir', () => {
    const choices = { ambar: 'bildir', ruhsat: 'esnaf', kredi: 'pazarla', avukat: 'takas' };
    const mid = at('nufus', { choices, faction: 'acikkapi' });
    expect(lastKeys(mid, { type: 'join', faction: 'golgepazar' })).toEqual(['error.switchLater']);
    expect(play([{ type: 'join', faction: 'golgepazar' }], at('denetim', { choices, faction: 'acikkapi' })).state.faction).toBe('golgepazar');
  });
  it('son görevin iki seçimi iki ayrı finale gider', () => {
    for (const option of ['sehir', 'deniz']) {
      const end = play([{ type: 'disconnect' }], perfect('sifir', { ...kit, route: ['akfener', 'uzunkaya', 'tuzburnu'], running: ['kilif', 'susturucu', 'geciktirici', 'oyalayici'] })).state;
      const s = play([{ type: 'choose', option }, { type: 'closeReport' }], end).state;
      expect(s.scene).toBe(`final${option}`);
      const after = play([{ type: 'sceneDone' }], s).state;
      expect(after.scene).toBe('son');
      expect(play([{ type: 'sceneDone' }], after).state.scene).toBeNull();
      expect(levelOf(after)).toBe(missions.length + 1);
    }
  });
});

describe('özel uygulamalar', () => {
  it('İkili iki katmanı da geçer, açık kalır, kapanınca bağlantı kopar', () => {
    const s = play([...go('alici'), ...pass('ikili'), ...pass('cozucu'), ...pass('temizleyici'), ...pass('ikili')], at('alici', { apps: { ...apps, ikili: 6 } })).state;
    expect(s.session?.passed).toBe(4);
    expect(s.running).toEqual(['kilif', 'susturucu', 'ikili']);
    expect(play([{ type: 'kill', app: 'ikili' }], s).state.session).toBeNull();
  });
  it('topluluk uygulaması para ile yazılamaz; hediye uygulamalar seviyeyle gelir', () => {
    expect(play([{ type: 'develop', app: 'ikili' }], rich()).keys).toEqual(['error.factionApp']);
    expect(withGifts(rich({ completed: doneBefore('avukat') })).apps.cozucu).toBe(2);
    expect(withGifts(rich({ completed: doneBefore('rozet') })).apps.taklitci).toBe(3);
  });
});

describe('pazar ve siparişler', () => {
  it('satış taban ödülün dörtte biridir, her satışta %10 düşer, yeni sürümle toparlar', () => {
    let s = play([{ type: 'release', name: 'Fener' }], at('ruhsat')).state;
    expect(saleOf(s)).toBe(45);
    s = play([{ type: 'disconnect' }], perfectFrom(s, 'ruhsat')).state;
    expect(s.report?.sale).toBe(45);
    expect(s.listing).toMatchObject({ name: 'Fener', version: 1, value: 0.9, earned: 45 });
    s = play([{ type: 'choose', option: 'esnaf' }, { type: 'closeReport' }], s).state;
    expect(lastKeys(s, { type: 'release', name: '' })).toEqual(['error.sameTool']);
    s = { ...s, apps: { ...s.apps, sessizkirici: 1 } };
    expect(play([{ type: 'release', name: '' }], s).state.listing).toMatchObject({ name: 'Fener', version: 2, value: 1 });
  });
  it('pazar 1. bölümde kapalıdır, sipariş bir kez teslim edilir', () => {
    expect(play([{ type: 'release', name: 'x' }], rich()).keys).toEqual(['error.marketClosed']);
    const s = at('ruhsat');
    expect(orderOf(s)?.chapter).toBe(2);
    const done = play([{ type: 'deliver' }], s).state;
    expect(done.credits).toBe(s.credits + 90);
    expect(play([{ type: 'deliver' }], done).keys).toEqual(['error.orderNotReady']);
    expect(play([{ type: 'deliver' }], at('ruhsat', { apps: newGame().apps })).keys).toEqual(['error.orderNotReady']);
  });
});

it('video oynarken oyun durur', () => {
  const s = at('ruhsat', { scene: 'imza' });
  expect(play([tick(50)], s).state.clock).toBe(s.clock);
  expect(play([{ type: 'accept', mission: 'ruhsat' }], s).state.missionId).toBeNull();
});

it('SOAR kesintisi kendi tüyosunu verir', () => {
  const s = play([{ type: 'accept', mission: 'soarplan' }, ...['akfener', 'uzunkaya', 'tuzburnu', 'gokliman'].map((proxy): Action => ({ type: 'toggleHop', proxy })), ...go('soarplan'), tick(3000)], at('soarplan', { running: [] })).state;
  expect(s.report?.kind).toBe('soar');
  expect(s.report?.hints[0]?.key).toBe('hint.soar');
  expect(currentMission(s)?.id).toBe('soarplan');
});
