import { expect, test, type Page } from '@playwright/test';
import { missions, orders } from '../../src/core/content';
import { nextVersion } from '../../src/core/rules';
import { newGame, type GameState } from '../../src/core/game';
import { serialize } from '../../src/core/save';
import { doneBefore } from '../../src/core/testkit';
import { gameVersion } from '../../src/core/version';
import { accept, log, open, press, start, startChapter, t, type, wait } from './steps';

/** Oyunu hazır bir kayıttan açar. */
async function resume(page: Page, state: Partial<GameState>) {
  await page.clock.install();
  await page.addInitScript((save) => sessionStorage.getItem('kuruldu') || (localStorage.setItem('kod-adi', save), sessionStorage.setItem('kuruldu', '1')), serialize({ ...newGame(), name: 'gece', ...state }));
  await page.goto('/');
  await press(page, /^Devam et/);
  await press(page, 'Oturumu aç');
}

test('fareyle: işi al, bellekte yer aç, yedeği indir, çık', async ({ page }) => {
  await start(page);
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
  await expect(page.getByRole('dialog', { name: 'Video: Son gece' })).toBeVisible();
  await press(page, 'Geç');
  await expect(page.getByTestId('credits')).toHaveText('300 ₵');
});

test('donanım ve uygulama pencereden alınır, para biter', async ({ page }) => {
  await resume(page, { credits: 300, completed: doneBefore('klinik') });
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
});

test('yeni oyun, kayıt varsa iki kez sorar; kayıt sayfa yenilenince sürer', async ({ page }) => {
  await resume(page, { credits: 80, completed: doneBefore('klinik') });
  await type(page, 'yukselt bellek');
  await expect(log(page)).toContainText('Bakiyen yetmiyor');
  await page.reload();
  await expect(page.getByRole('button', { name: /^Devam et/ })).toContainText('gece, seviye 4');
  await press(page, 'Yeni oyun');
  await press(page, 'Kaydın silinecek. Emin misin?');
  await press(page, 'Geç');
  await page.getByLabel('Kod adın').fill('yeni');
  await press(page, 'Oturumu aç');
  await startChapter(page);
  await expect(page.getByTestId('credits')).toHaveText('200 ₵');
});

test('bölüm açılışı, önceki bölümün videosundan sonra bir kez görünür', async ({ page }) => {
  await resume(page, { completed: missions.filter((m) => m.chapter === 1).map((m) => m.id), scene: 'imza' });
  await press(page, 'Geç');
  await expect(page.getByRole('heading', { name: 'Mahalle Ağı' })).toBeVisible();
  await expect(page.getByLabel('Komut satırı')).toBeHidden();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Komut satırı')).toBeVisible();
  await page.reload();
  await press(page, /^Devam et/);
  await press(page, 'Oturumu aç');
  await expect(page.getByLabel('Komut satırı')).toBeVisible();
});

test('3. bölüm başında liman telsizi proxy türlerini okur, kapatılınca susar', async ({ page }) => {
  await resume(page, { completed: missions.filter((m) => m.chapter < 3).map((m) => m.id), scene: 'dun' });
  await press(page, 'Geç');
  await startChapter(page);
  const radio = page.getByRole('region', { name: 'Liman telsizi' });
  await expect(radio).toContainText('Hızlı hatlar Tuzburnu ve Gökliman');
  await radio.getByRole('button', { name: 'Kapat' }).click();
  await expect(radio).toBeHidden();
  await page.reload();
  await press(page, /^Devam et/);
  await press(page, 'Oturumu aç');
  await expect(page.getByLabel('Komut satırı')).toBeVisible();
  await expect(radio).toBeHidden();
});

test('seçim yapılmadan pencere kapanmaz, sayfa yenilenince yine sorulur', async ({ page }) => {
  await resume(page, { completed: doneBefore('klinik'), asking: 'ambar' });
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Bu karar geri alınmaz');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  await page.reload();
  await press(page, /^Devam et/);
  await press(page, 'Oturumu aç');
  await dialog.locator('.choice button').first().click();
  await press(page, 'Devam et');
  await expect(dialog).toBeHidden();
  await open(page, 'Arşiv');
  await expect(page.getByRole('main')).not.toContainText('Henüz bir seçim yapmadın');
});

test('postada gönderene basınca kişinin kartı açılır, kartlar klavyeyle de gezilir', async ({ page }) => {
  await resume(page, { completed: doneBefore('ambar') });
  await open(page, 'Posta');
  await press(page, 'Sami Tekin, Kıyı Ambarı: kim olduğunu gör');
  const card = page.getByRole('button', { name: /^Sami Tekin/ });
  await expect(card).toHaveAttribute('aria-expanded', 'true');
  await expect(card).toBeFocused();
  await expect(page.getByRole('main')).toContainText('maaşı kesildi');
  await expect(page.getByRole('main')).not.toContainText('Elif Sönmez');
  await press(page, /^Deniz/);
  await expect(page.getByRole('main')).toContainText('Ailen kadar yakındı');
  await expect(card).toHaveAttribute('aria-expanded', 'false');
});

test('video izlenmeden sayfa kapanırsa oyun videodan sürer; arşivden yeniden izlenir', async ({ page }) => {
  await resume(page, { completed: missions.slice(0, 5).map((m) => m.id), scene: 'imza' });
  const video = page.getByRole('dialog', { name: 'Video: İmza' });
  await expect(video).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(video).toBeHidden();
  await startChapter(page);
  await open(page, 'Arşiv');
  await press(page, 'İzle: İmza');
  await expect(video).toBeVisible();
  await press(page, 'Geç');
  await expect(page.getByRole('main')).toContainText('Videolar');
});

test('yakalanır, cezasını öder, yeniden dener', async ({ page }) => {
  await start(page);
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
  await start(page);
  await accept(page);
  await type(page, 'tara', 'baglan');
  await page.clock.fastForward(60_000);
  await expect(page.getByRole('meter')).toHaveText('3 / 35');
  await press(page, 'Duraklat');
  await page.clock.fastForward(200_000);
  await expect(page.getByRole('meter')).toHaveText('3 / 35');
});

test('İngilizceye geçince ekranda Türkçe arayüz metni kalmaz', async ({ page }) => {
  await start(page);
  await accept(page);
  await type(page, 'tara');
  await press(page, 'English');
  await expect(log(page)).toContainText('Layers, outermost first');
  await expect(page.getByRole('button', { name: 'connect', exact: true })).toBeVisible();
  for (const text of ['Bilgisayar', 'Kapalı uygulamalar', 'Sıradaki iş']) await expect(page.getByText(text)).toHaveCount(0);
});

test('1024 x 768 ekranda taşma yok, komut satırı hep görünür', async ({ page }) => {
  await start(page);
  await page.setViewportSize({ width: 1024, height: 768 });
  await accept(page);
  await type(page, 'yardim', 'tara', 'baglan');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await expect(page.getByLabel('Komut satırı')).toBeInViewport({ ratio: 1 });
});

test('radyo: parça geçer, istasyon değişir, bellek için kapatılınca da çalar; seçim sayfa yenilenince sürer', async ({ page }) => {
  await resume(page, { completed: doneBefore('klinik') });
  const radio = page.getByRole('group', { name: 'Radyo' });
  await wait(page, 1);
  await expect(radio).toContainText('Son Vapur');
  await press(page, 'Sıradaki parça');
  await expect(radio).toContainText('Islak Kaldırım');
  await press(page, 'Radyo uygulamasını kapat');
  await wait(page, 1);
  await expect(radio).toContainText('Islak Kaldırım');
  await radio.getByLabel('İstasyon').selectOption({ label: '101.0 Sıfır Gün' });
  await wait(page, 1);
  await expect(radio.locator('.playing')).toHaveText('Açık Port');
  await page.reload();
  await press(page, /^Devam et/);
  await press(page, 'Oturumu aç');
  await wait(page, 1);
  await expect(radio.locator('.playing')).toHaveText('Açık Port');
  await press(page, 'Radyoyu aç veya kapat');
  await expect(radio.locator('.playing')).toHaveText('kapalı');
});

test('radyo: parça gerçekten çalar, bitince sunucu konuşur, ardından sıradaki parça gelir', async ({ page }) => {
  await page.addInitScript(() => {
    const Real = window.Audio;
    const made: HTMLAudioElement[] = [];
    Object.assign(window, { made, Audio: function (src?: string) { const a = new Real(src); made.push(a); return a; } });
  });
  await resume(page, { completed: doneBefore('klinik') });
  const playing = page.getByRole('group', { name: 'Radyo' }).locator('.playing');
  const finish = () => page.evaluate(async () => {
    const radio = (window as unknown as { made: HTMLAudioElement[] }).made.find((a) => /radio|voice/.test(a.src))!;
    while (!(radio.currentTime > 0 && !radio.paused)) await new Promise(requestAnimationFrame);
    radio.currentTime = radio.duration - 0.2;
  });
  await wait(page, 1);
  await expect(playing).toHaveText('Son Vapur');
  await finish();
  await expect(playing).toHaveText('Sunucu konuşuyor');
  await finish();
  await expect(playing).toHaveText('Islak Kaldırım');
});

test('ses ayarları: kanallar ayrı ayarlanır, listeden parça seçilir, bağlantıda oyun duraklar; ayar kalır', async ({ page }) => {
  await resume(page, { completed: doneBefore('klinik') });
  await wait(page, 1);
  await accept(page);
  await type(page, 'kapat radyo', 'tara', 'baglan');
  const pause = page.locator('.pause');
  await expect(pause).toHaveText('Duraklat');
  await press(page, 'Ses ayarları');
  const panel = page.getByRole('dialog', { name: 'Ses ayarları' });
  await expect(pause).toHaveText('Devam et');
  for (const name of ['Genel ses', 'Radyo', 'Oyun ve video müziği', 'Video konuşmaları', 'Yağmur', 'Efektler']) await expect(panel.getByLabel(name, { exact: true })).toBeVisible();
  await panel.getByLabel('Yağmur').fill('20');
  await panel.getByRole('button', { name: 'Gölge Trafik' }).click();
  await panel.getByRole('button', { name: 'Tamam' }).click();
  await expect(pause).toHaveText('Duraklat');
  await expect(page.getByRole('group', { name: 'Radyo' }).locator('.playing')).toHaveText('Gölge Trafik');
  await page.reload();
  await press(page, 'Ses ayarları');
  await expect(panel.getByLabel('Yağmur')).toHaveValue('20');
  await panel.getByRole('button', { name: 'Varsayılana dön' }).click();
  await expect(panel.getByLabel('Yağmur')).toHaveValue('0');
});

test('yağmur kapalı başlar, radyonun yanındaki düğmeyle açılır ve ayar kalır', async ({ page }) => {
  await resume(page, { completed: doneBefore('klinik') });
  const rain = page.getByRole('button', { name: 'Yağmur sesini aç veya kapat' });
  await expect(rain).toHaveAttribute('aria-pressed', 'false');
  await rain.click();
  await expect(rain).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await press(page, /^Devam et/);
  await press(page, 'Oturumu aç');
  await expect(rain).toHaveAttribute('aria-pressed', 'true');
  await rain.click();
  await expect(rain).toHaveAttribute('aria-pressed', 'false');
});

test('2. bölümde hızlı düğmeler sıradaki uygulamayı ele vermez, yanlış uygulama iz bırakır', async ({ page }) => {
  await resume(page, { completed: doneBefore('nakliye'), apps: { ...newGame().apps, temizleyici: 1 } });
  await accept(page);
  await type(page, 'kapat radyo', 'tara', 'baglan', 'tunel');
  await wait(page, 17);
  const buttons = page.getByRole('group', { name: 'Hızlı komutlar' }).getByRole('button');
  await expect(buttons).toContainText(['tunel', 'kirici', 'temizleyici', 'cikis']);
  await press(page, 'kirici');
  await expect(log(page)).toContainText('Kırıcı bu katmanı geçemedi ve 4 iz bıraktı. Sıradaki katman: Kayıt.');
  await press(page, 'temizleyici');
  await expect(log(page).getByRole('progressbar', { name: 'Temizleyici' })).toBeVisible();
});

test('pazarda geliştirince pazarda kalınır; fiyat, sonuç ve siparişin durumu yazar', async ({ page }) => {
  const order = orders.find((o) => o.chapter === 2)!;
  const [first, second] = order.needs;
  const apps = { ...newGame().apps, [first!.app]: first!.version - 1, [second!.app]: second!.version - 1 };
  const price = (n: typeof first) => nextVersion(apps, n!.app)!.price;
  const name = (n: typeof first) => `${t(`app.${n!.app}`)} ${n!.version}.0 sürümünü yaz: ${price(n)} ₵`;
  await resume(page, { completed: missions.slice(0, 6).map((m) => m.id), apps, credits: price(first) });
  await open(page, 'Pazar');
  const main = page.getByRole('main');
  await expect(main).toContainText(`Sipariş: 0/${order.needs.length} hazır`);
  await main.getByRole('button', { name: name(first) }).click();
  await expect(main.getByRole('status')).toContainText(`${t(`app.${first!.app}`)} ${first!.version}.0 hazır`);
  await expect(main).toContainText(`Sipariş: 1/${order.needs.length} hazır`);
  await expect(page.getByLabel('Komut satırı')).toBeHidden();
  await expect(main.getByRole('button', { name: name(second) })).toBeDisabled();
  await expect(main).toContainText('Bakiyen yetmiyor');
});

test('yorgun ve kapalı proxy haritada yazar; Pazar’dan alınan haritaya gelir ve rotaya girer', async ({ page }) => {
  await resume(page, { credits: 300, completed: doneBefore('carsi'), apps: { ...newGame().apps, zincir: 1, temizleyici: 1 }, tired: ['akfener'], burned: 'gokliman' });
  await accept(page);
  await open(page, 'Harita');
  await expect(page.getByRole('button', { name: 'Akfener zincire ekle' })).toContainText('yorgun');
  await expect(page.getByRole('button', { name: 'Gökliman zincire ekle' })).toBeDisabled();
  await open(page, 'Pazar');
  await press(page, 'Dayanıklı proxy al: 45 ₵');
  await expect(page.getByTestId('credits')).toHaveText('255 ₵');
  await expect(page.getByRole('status').filter({ hasText: 'Özel 1' })).toContainText('Dayanıklı');
  await open(page, 'Harita');
  await press(page, 'Özel 1 zincire ekle');
  await expect(page.getByRole('main')).toContainText('Takip süresi: 36 sn');
});

test('ses, müzik ve videolar sürümlü adresle istenir, eskisi önbellekten çalınmaz', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => {
    if (/\.(mp3|webm|jpg)/.test(r.url())) asked.push(r.url());
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Yeni oyun' }).click();
  await expect.poll(() => asked.filter((u) => u.includes('/voice/')).length, { timeout: 30_000 }).toBeGreaterThan(0);
  expect(asked.filter((u) => !/\?v=[0-9a-f]{10}$/.test(u))).toEqual([]);
});

test('daha yeni sürümün kaydı açılmaz ve ezilmez, oyuncuya söylenir', async ({ page }) => {
  await resume(page, { credits: 80, completed: doneBefore('klinik') });
  // Başka sekmede yeni sürüm oynanmış gibi kaydın damgası ileri alınır.
  const newer = await page.evaluate(() => {
    const save = JSON.stringify({ ...JSON.parse(localStorage.getItem('kod-adi')!), game: '999.0.0', credits: 5000 });
    localStorage.setItem('kod-adi', save);
    return save;
  });
  const stored = () => page.evaluate(() => localStorage.getItem('kod-adi'));
  await press(page, 'Radyo uygulamasını kapat');
  await expect(page.getByRole('alert')).toContainText('daha yeni bir sürümünden');
  expect(await stored()).toBe(newer);
  await press(page, 'Sayfayı yenile');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Devam et/ })).toBeHidden();
  await press(page, 'Yeni oyun');
  expect(await stored()).toBe(newer);
  await press(page, 'Kaydın silinecek. Emin misin?');
  await press(page, 'Geç');
  await page.getByLabel('Kod adın').fill('yeni');
  await press(page, 'Oturumu aç');
  await startChapter(page);
  await expect(page.getByTestId('credits')).toHaveText('200 ₵');
  expect(JSON.parse((await stored())!)).toMatchObject({ name: 'yeni', game: gameVersion });
});

test('okunamayan kayıt söylenir; sürüm ve yenilikler başlangıç ekranındadır', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('kod-adi', '{bozuk'));
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Kaydın okunamadı');
  await press(page, `Sürüm ${gameVersion}`);
  const notes = page.getByRole('dialog', { name: 'Yenilikler' });
  await expect(notes.getByRole('heading', { level: 3 }).first()).toContainText(gameVersion);
  await expect(notes.getByRole('heading', { name: 'Yenilikler' })).toBeInViewport();
  await notes.getByRole('button', { name: 'Kapat' }).click();
  await expect(notes).toBeHidden();
});
