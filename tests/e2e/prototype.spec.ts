import { expect, test, type Page } from '@playwright/test';

const press = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true }).click();
const type = async (page: Page, command: string) => {
  await page.getByLabel('Komut satırı').fill(command);
  await page.keyboard.press('Enter');
};

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
});

test('fareyle: tara, araç kur, bağlan, yedeği al, çık', async ({ page }) => {
  await press(page, 'Tara');
  await press(page, 'Tünel modülünü ekle');
  await press(page, 'Kırıcı modülünü ekle');
  await press(page, 'Bağlan');
  await press(page, 'Tünel çalıştır');
  await page.clock.runFor(11_000);
  await press(page, 'Kırıcı çalıştır');
  await page.clock.runFor(11_000);
  await press(page, 'Oku: notlar.txt');
  await expect(page.getByRole('log')).toContainText('bütün borçlar sıfır');
  await press(page, 'İndir: yedek-14-kasim.csv');
  await page.clock.runFor(9_000);
  await expect(page.getByRole('log')).toContainText('son yedek bu değil');
  await press(page, 'İndir: yedek-13-kasim.csv');
  await page.clock.runFor(9_000);
  await press(page, 'Çık');
  await expect(page.getByRole('dialog')).toContainText('Görev tamam');
  await press(page, 'Raporu kapat');
  await expect(page.getByTestId('credits')).toHaveText('300 ₵');
});

test('klavyeyle: eksik araçla takılır, yakalanır, yeniden dener', async ({ page }) => {
  await type(page, 'tara');
  await type(page, 'kur kırıcı');
  await type(page, 'balgan');
  await expect(page.getByRole('log')).toContainText('Bunu mu demek istedin: baglan');
  await type(page, 'baglan');
  await type(page, 'calistir kirici');
  await expect(page.getByRole('log')).toContainText('Araçta onu geçen Tünel yok');
  await page.clock.fastForward(701_000);
  await expect(page.getByRole('dialog')).toContainText('Yakalandın');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('credits')).toHaveText('175 ₵');
  await type(page, 'kur tunel kirici');
  await type(page, 'baglan');
  await expect(page.getByRole('meter')).toHaveText('0 / 35');
});

test('duraklatınca iz artmaz', async ({ page }) => {
  await type(page, 'tara');
  await type(page, 'kur tunel kirici');
  await type(page, 'baglan');
  await page.clock.fastForward(60_000);
  await expect(page.getByRole('meter')).toHaveText('3 / 35');
  await press(page, 'Duraklat');
  await page.clock.fastForward(200_000);
  await expect(page.getByRole('meter')).toHaveText('3 / 35');
});

test('İngilizceye geçince ekranda Türkçe arayüz metni kalmaz', async ({ page }) => {
  await type(page, 'tara');
  await press(page, 'English');
  await expect(page.getByRole('log')).toContainText('Layers, outermost first');
  await expect(page.getByRole('button', { name: 'Connect', exact: true })).toBeVisible();
  await expect(page.getByText('Araç atölyesi')).toHaveCount(0);
});

test('1024 x 768 ekranda taşma yok', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await type(page, 'tara');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  // Dosya listesi uzasa da komut satırı ekranda kalır.
  await type(page, 'kur tunel kirici');
  await type(page, 'baglan');
  await type(page, 'calistir tunel');
  await page.clock.runFor(11_000);
  await type(page, 'calistir kirici');
  await page.clock.runFor(11_000);
  await expect(page.getByLabel('Komut satırı')).toBeInViewport({ ratio: 1 });
});
