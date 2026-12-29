import { expect, test, type Page } from '@playwright/test';
import { missions } from '../../src/core/content';
import { newGame, openMissions, reduce, type Action, type GameState } from '../../src/core/game';
import { serialize } from '../../src/core/save';
import { career } from '../../src/core/testkit';
import { open, perform, press, start, t } from './steps';

const guild = { faction: 'acikkapi', ending: 'sehir' } as const;

/** Otomatik oyuncunun eylemlerini ekrandan yapar; her işten sonra ekrandaki bakiye kurallarla aynı olmalı. */
async function follow(page: Page, log: Action[], from: GameState): Promise<GameState> {
  let state = from;
  for (const action of log) {
    const mission = action.type === 'accept' ? openMissions(state).find((m) => m.id === action.mission)! : null;
    const asked = missions.find((m) => m.id === state.asking);
    const seen: Action = action.type === 'choose' ? { type: 'choose', option: String(asked!.choice!.findIndex((c) => c.id === action.option)) } : action;
    await test.step(`${action.type} ${mission?.id ?? ''}`, () => perform(page, seen, () => t(`mail.${mission!.textId}.subject`, mission!.params)));
    state = reduce(state, action).state;
    if (action.type === 'disconnect') await expect(page.getByRole('dialog')).toContainText('Görev tamam');
    if (action.type === 'sceneDone' && state.scene === 'son') {
      await expect(page.getByRole('heading', { name: 'Şehir hatırladı' })).toBeVisible();
      await expect(page.getByRole('main')).toContainText('Açık Kapı üyesiydin');
    }
    if (action.type === 'closeReport' && !state.scene) await expect(page.getByTestId('credits')).toHaveText(`${state.credits.toLocaleString('tr')} ₵`);
  }
  return state;
}
const watch = (page: Page) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
};
/** Oyunun üç parçası: her parça bir öncekinin bittiği yerden, kayıttan başlar ve ayrı ayrı koşar. */
const cuts = [0, 21, 42, 64];
function part(n: number) {
  const { log } = career(guild);
  const at = (count: number) => {
    let s = newGame();
    for (const [i, action] of log.entries()) {
      if (!s.missionId && !s.scene && !s.report && s.completed.filter((id) => missions.some((m) => m.id === id)).length === count) return { index: i, state: s };
      s = reduce(s, action).state;
    }
    return { index: log.length, state: s };
  };
  const [first, last] = [at(cuts[n]!), at(cuts[n + 1]!)];
  return { from: first.state, log: log.slice(first.index, last.index) };
}

test('başlangıç ekranından 21. göreve: topluluk, pazar ve ilk yeni makine', async ({ page }) => {
  test.setTimeout(600_000);
  const errors = watch(page);
  const { from, log } = part(0);
  await start(page);
  await follow(page, log, from);
  expect(errors).toEqual([]);
});

for (const n of [1, 2]) {
  test(n === 1 ? 'kayıttan 42. göreve: iş istasyonu ve sunucu' : 'kayıttan son sözlere: kabin, aynalar ve şehir finali', async ({ page }) => {
    test.setTimeout(600_000);
    const errors = watch(page);
    const { from, log } = part(n);
    await page.clock.install();
    await page.addInitScript((save) => localStorage.setItem('kod-adi', save), serialize({ ...from, name: 'gece' }));
    await page.goto('/');
    await press(page, /^Devam et/);
    await press(page, 'Oturumu aç');
    await follow(page, log, from);
    if (n === 2) {
      await expect(page.getByRole('banner')).toContainText('Seviye 65');
      await open(page, 'Arşiv');
      await expect(page.getByRole('button', { name: /^İzle:/ })).toHaveCount(10);
      await open(page, 'Posta');
      await expect(page.getByRole('main')).toContainText('sözleşme');
    }
    expect(errors).toEqual([]);
  });
}

test('kayıttan son göreve: Deniz finali kendi videosuna ve son sözlerine gider', async ({ page }) => {
  const { log } = career({ ending: 'deniz' });
  const last = log.findLastIndex((a) => a.type === 'accept');
  let state = log.slice(0, last).reduce((s, a) => reduce(s, a).state, newGame());
  await page.clock.install();
  await page.addInitScript((save) => localStorage.setItem('kod-adi', save), serialize({ ...state, name: 'gece' }));
  await page.goto('/');
  await press(page, /^Devam et/);
  await expect(page.getByRole('main')).toContainText('Tekrar hoş geldin, gece');
  await press(page, 'Oturumu aç');
  for (const action of log.slice(last)) {
    const seen: Action = action.type === 'choose' ? { type: 'choose', option: '1' } : action;
    await perform(page, seen, () => t('mail.sifir.subject'));
    state = reduce(state, action).state;
    if (state.scene === 'finaldeniz' && !state.report) await expect(page.getByRole('dialog', { name: 'Video: Final: Deniz' })).toBeVisible();
    if (state.scene === 'son') await expect(page.getByRole('heading', { name: 'Deniz geri döndü' })).toBeVisible();
  }
  await expect(page.getByRole('banner')).toContainText('Seviye 65');
});
