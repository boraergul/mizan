import { expect, test, type Page } from '@playwright/test';

const press = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true }).click();
const open = (page: Page, view: string) =>
  page.getByRole('navigation').getByRole('button', { name: view }).click();
const type = async (page: Page, ...lines: string[]) => {
  for (const line of lines) {
    await page.getByLabel('Komut satırı').fill(line);
    await page.keyboard.press('Enter');
  }
};
const accept = async (page: Page) => {
  await open(page, 'Posta');
  await press(page, 'İşi kabul et');
};
const wait = (page: Page, seconds: number) => page.clock.fastForward(seconds * 1000);
const log = (page: Page) => page.getByRole('log');

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
});

test('fareyle: işi al, bellekte yer aç, yedeği indir, çık', async ({ page }) => {
  await accept(page);
  await press(page, 'tara');
  await press(page, 'baglan');
  await press(page, 'Tünel uygulamasını çalıştır');
  await wait(page, 11);
  await press(page, 'Kırıcı uygulamasını çalıştır');
  await expect(log(page)).toContainText('Bellek yetmiyor: Kırıcı 1,6 GB istiyor, 1,2 GB boş');
  await press(page, 'Radyo uygulamasını kapat');
  await press(page, 'Kırıcı uygulamasını çalıştır');
  await wait(page, 11);
  await press(page, 'ls');
  await press(page, 'cat notlar.txt');
  await expect(log(page)).toContainText('bütün borçlar sıfır');
  await press(page, 'indir yedek-14-kasim.csv');
  await wait(page, 9);
  await expect(log(page)).toContainText('son yedek bu değil');
  await press(page, 'indir yedek-13-kasim.csv');
  await wait(page, 9);
  await press(page, 'cikis');
  await expect(page.getByRole('dialog')).toContainText('Görev tamam');
  await press(page, 'Raporu kapat');
  await expect(page.getByTestId('credits')).toHaveText('300 ₵');
});

test('klavyeyle: dört seviyeyi de bitirir', async ({ page }) => {
  await accept(page);
  await type(page, 'tara', 'baglan', 'kapat radyo', 'tunel');
  await wait(page, 11);
  await type(page, 'kirici');
  await wait(page, 11);
  await type(page, 'indir yedek-13-kasim.csv');
  await wait(page, 9);
  await type(page, 'cikis');
  await press(page, 'Raporu kapat');

  await open(page, 'Bilgisayar');
  await press(page, /^Bellek/);
  await press(page, 'Yükselt: 120 ₵');
  await expect(page.getByRole('main')).toContainText('Yonga 2×4');
  await open(page, 'Uygulamalar');
  await press(page, /Susturucu/);
  await press(page, '1.0 sürümünü yaz: 120 ₵');
  await press(page, /Temizleyici/);
  await press(page, '1.0 sürümünü yaz: 60 ₵');
  await expect(page.getByTestId('credits')).toHaveText('0 ₵');

  await accept(page);
  await type(page, 'susturucu', 'tara', 'baglan', 'tunel');
  await wait(page, 11);
  await type(page, 'kirici');
  await wait(page, 17);
  await type(page, 'temizleyici');
  await wait(page, 11);
  await type(page, 'cat sef-notu.txt', 'indir kapi-b.log');
  await wait(page, 16);
  await type(page, 'cikis');
  await expect(page.getByRole('dialog')).toContainText('Kazanç: 180 ₵');
  await expect(page.getByRole('dialog')).toContainText('Yeni savunma: EDR');

  await press(page, 'Raporu kapat');

  // 3. seviye: EDR, Kılıf açık değilse Kırıcı'yı kapatır.
  await accept(page);
  await type(page, 'kapat susturucu', 'tara', 'baglan', 'tunel');
  await wait(page, 11);
  await type(page, 'kirici');
  await wait(page, 9);
  await expect(log(page)).toContainText('EDR Kırıcı uygulamasını yakaladı');
  await type(page, 'cikis', 'gelistir kilif', 'kilif', 'baglan', 'tunel');
  await wait(page, 11);
  await type(page, 'kirici');
  await wait(page, 11);
  await type(page, 'temizleyici');
  await wait(page, 11);
  await type(page, 'indir teslimat-gece.csv');
  await wait(page, 17);
  await type(page, 'cikis');
  await expect(page.getByRole('dialog')).toContainText('Yeni savunma: takip');
  await press(page, 'Raporu kapat');

  // 4. seviye: proxy zinciri ve takip.
  await type(page, 'gelistir zincir', 'gelistir gozcu');
  await accept(page);
  await type(page, 'gozcu', 'susturucu', 'tara');
  await open(page, 'Harita');
  await press(page, 'Kırlangıç zincire ekle');
  await press(page, 'Akfener zincire ekle');
  await press(page, 'Uzunkaya zincire ekle');
  await expect(page.getByRole('main')).toContainText('Takip süresi: 58 sn');
  await open(page, 'Shell');
  await type(page, 'baglan', 'tunel');
  await wait(page, 17);
  await type(page, 'kirici');
  await wait(page, 17);
  await type(page, 'temizleyici');
  await wait(page, 17);
  await expect(page.getByTestId('track')).toHaveText(/^\d+ sn$/);
  await type(page, 'indir esitleme-14.log');
  await wait(page, 40);
  await type(page, 'cikis');
  await expect(page.getByRole('dialog')).toContainText('Yeni savunma: Honeypot');
  await press(page, 'Raporu kapat');

  // 5. seviye: üretilen ilk iş. Dedektör honeypot'u işaretler; sayfa yenilenince kayıt sürer.
  await page.reload();
  await expect(log(page)).toContainText('Kaydın yüklendi. Seviye 5.');
  await type(page, 'gelistir dedektor', 'kapat susturucu', 'kapat gozcu', 'dedektor');
  await accept(page);
  await type(page, 'tara', 'baglan', 'tunel');
  await wait(page, 17);
  await type(page, 'kirici');
  await wait(page, 17);
  await type(page, 'temizleyici');
  await wait(page, 17);
  await type(page, 'ls');
  await expect(log(page)).toContainText('Honeypot, dokunma');
});

test('baştan başlamak iki kez sorar', async ({ page }) => {
  await type(page, 'yukselt bellek');
  await expect(page.getByTestId('credits')).toHaveText('80 ₵');
  await press(page, 'Baştan başla');
  await expect(page.getByTestId('credits')).toHaveText('80 ₵');
  await press(page, 'Emin misin?');
  await expect(page.getByTestId('credits')).toHaveText('200 ₵');
});

test('yakalanır, cezasını öder, yeniden dener', async ({ page }) => {
  await accept(page);
  await type(page, 'balgan');
  await expect(log(page)).toContainText('Bunu mu demek istedin: baglan');
  await type(page, 'tara', 'baglan', 'kirici');
  await expect(log(page)).toContainText('Onu Tünel geçer');
  await page.clock.fastForward(701_000);
  await expect(page.getByRole('dialog')).toContainText('Yakalandın');
  await expect(page.getByRole('dialog')).toContainText('Bir daha yakalanırsan yeni bir tüyo açılır');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('credits')).toHaveText('175 ₵');
  await type(page, 'tuyo');
  await expect(log(page)).toContainText('içeride geçen süreden');
  await type(page, 'baglan');
  await expect(page.getByRole('meter')).toHaveText('0 / 35');
});

test('duraklatınca iz artmaz', async ({ page }) => {
  await accept(page);
  await type(page, 'tara', 'baglan');
  await page.clock.fastForward(60_000);
  await expect(page.getByRole('meter')).toHaveText('3 / 35');
  await press(page, 'Duraklat');
  await page.clock.fastForward(200_000);
  await expect(page.getByRole('meter')).toHaveText('3 / 35');
});

test('İngilizceye geçince ekranda Türkçe arayüz metni kalmaz', async ({ page }) => {
  await accept(page);
  await type(page, 'tara');
  await press(page, 'English');
  await expect(log(page)).toContainText('Layers, outermost first');
  await expect(page.getByRole('button', { name: 'connect', exact: true })).toBeVisible();
  for (const text of ['Bilgisayar', 'Kapalı uygulamalar', 'Sıradaki iş']) await expect(page.getByText(text)).toHaveCount(0);
});

test('1024 x 768 ekranda taşma yok, komut satırı hep görünür', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await accept(page);
  await type(page, 'yardim', 'tara', 'baglan');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await expect(page.getByLabel('Komut satırı')).toBeInViewport({ ratio: 1 });
});
