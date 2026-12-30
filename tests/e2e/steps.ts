import { expect, type Page } from '@playwright/test';
import { appWord, commandWord, formatWord, partWord } from '../../src/core/commands';
import type { Action } from '../../src/core/game';
import { translate } from '../../src/i18n';

export const t = (key: string, params = {}) => translate('tr', key, params);
export const press = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true }).click();
export const open = (page: Page, view: string) => page.getByRole('navigation').getByRole('button', { name: view }).click();
export const type = async (page: Page, ...lines: string[]) => {
  for (const line of lines) {
    await page.getByLabel('Komut satırı').fill(line);
    await page.keyboard.press('Enter');
  }
};
export const accept = async (page: Page) => {
  await open(page, 'Posta');
  await press(page, 'İşi kabul et');
};
export const wait = (page: Page, seconds: number) => page.clock.fastForward(Math.ceil(seconds * 1000));
export const log = (page: Page) => page.getByRole('log');

/** Başlangıç ekranından masaüstüne: açılış videosu geçilir, kod adı yazılır. */
export async function start(page: Page, name = 'gece') {
  await page.clock.install();
  await page.goto('/');
  await press(page, 'Yeni oyun');
  await expect(page.getByRole('dialog', { name: 'Video: Uzun Kesinti' })).toBeVisible();
  await press(page, 'Geç');
  await page.getByLabel('Kod adın').fill(name);
  await press(page, 'Oturumu aç');
  await startChapter(page);
}

/** Bölüm başında açılan ara ekranı geçer. */
export const startChapter = (page: Page) => press(page, 'Bölüme başla');

/** Kuralların bir eylemini, oyuncunun yapacağı gibi ekrandan yapar. */
export async function perform(page: Page, action: Action, titleOf: (id: string) => string) {
  const word = (name: Parameters<typeof commandWord>[0]) => commandWord(name, 'tr');
  if (await page.locator('.chapter-card').isVisible()) await startChapter(page);
  switch (action.type) {
    case 'tick':
      return wait(page, action.seconds + 0.15);
    case 'accept':
      await open(page, 'Posta');
      await page.getByRole('main').getByRole('button', { name: titleOf(action.mission) }).first().click();
      return page.getByRole('main').getByRole('button', { name: /İşi kabul et|Tekrar oyna/ }).click();
    case 'run':
      return type(page, appWord(action.app, 'tr'));
    case 'kill':
    case 'develop':
    case 'renew':
      return type(page, `${word(action.type)} ${appWord(action.app, 'tr')}`);
    case 'upgrade':
      return type(page, `${word('upgrade')} ${partWord(action.part, 'tr')}`);
    case 'format':
      return type(page, `${word('format')} ${formatWord(action.format, 'tr')}`);
    case 'toggleHop':
      return type(page, `${word('route')} ${action.proxy}`);
    case 'jump':
      return type(page, `${word('jump')} ${action.host}`);
    case 'download':
      return type(page, `${word('download')} ${action.file}`);
    case 'scan':
    case 'connect':
    case 'disconnect':
      return type(page, word(action.type));
    case 'choose': {
      const dialog = page.getByRole('dialog');
      await page.keyboard.press('Escape');
      await expect(dialog).toContainText('Bu karar geri alınmaz');
      return dialog.locator('.choice button').nth(Number(action.option)).click();
    }
    case 'closeReport':
      return page.getByRole('dialog').locator('.main').click();
    case 'sceneDone':
      return page.getByRole('button', { name: /^(Geç|Şehre dön)$/ }).click();
    case 'join':
      await open(page, 'Körfez');
      await page.getByRole('main').getByRole('button', { name: /Katıl|Bu topluluğa geç/ }).click();
      return open(page, 'Shell');
    case 'release':
      await open(page, 'Pazar');
      if (action.name) await page.getByLabel('Aracın adı').fill(action.name);
      await page.getByRole('main').getByRole('button', { name: /Pazara çıkar|sürümünü yayınla/ }).click();
      return open(page, 'Shell');
    case 'deliver':
      await open(page, 'Pazar');
      await page.getByRole('main').getByRole('button', { name: /Teslim et/ }).click();
      return open(page, 'Shell');
    default:
      throw new Error(`Ekran karşılığı yok: ${action.type}`);
  }
}
