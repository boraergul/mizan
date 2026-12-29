# Kod Adı

Tarayıcıda oynanan, tek oyunculu, hikâyeli bir hacking oyunu. Oyundaki bütün şirketler, kişiler, adresler ve açıklar kurgusaldır; oyun hiçbir gerçek sisteme bağlanmaz.

Dokuz yıl önce şehir on bir gün karanlıkta kaldı. Işıklar geri geldiğinde kardeşin Deniz hiçbir kayıtta yoktu. Şimdi onun eski cihazı sende ve ilk iş postanda.

- Altı bölümde 40 ana görev, 9 topluluk görevi, hikâyeden sonra sınırsız sözleşme
- Güvenlik duvarı, kimlik, kayıt, şifreleme ve NAC katmanları; EDR, takip, honeypot, WAF, SIEM, SOAR ve Bekçi
- Üç boyutlu, yükseltilebilen bir bilgisayar; 17 uygulama; araç pazarı ve siparişler
- 12 hikâye seçimi, üç topluluk, iki final, üç zorluk
- Neon cam arabirimi: arkada iz arttıkça soğuk ışığa dönen yağmurlu şehir
- Sekiz video, Türkçe ve İngilizce konuşmalar
- Üç istasyon ve 11 parçalı radyo, ayrıntılı ses ayarları

Oyna: https://boraergul.github.io/mizan/ (`main`’e her birleşmede kendiliğinden güncellenir)

## Kurulum

Node.js 22 veya üstü gerekir.

```sh
npm install
npm run dev
```

## Komutlar

| Komut | İşi |
| --- | --- |
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` | Tip denetimi ve `dist/` çıktısı |
| `npm test` | Oyun kurallarının birim testleri |
| `npm run e2e` | Oyunu tarayıcıda oynayan testler. İlk seferde `npx playwright install chromium` gerekir |

## Veriler

| Dosya | İçerik |
| --- | --- |
| `src/story/chapter1.ts` … `chapter6.ts` | Ana görevler: katmanlar, dosyalar, seçimler ve iki dilde metinleri |
| `src/story/factions.ts` | Topluluk görevleri |
| `src/story/news.ts`, `endings.ts`, `videos.ts` | Haberler, son sözler, videoların altyazıları |
| `src/story/radio.ts` | Radyo istasyonları, parçalar ve anonslar |
| `src/data/hardware.json` | Anakart, işlemci, bellek ve ethernet kartı seviyeleri, fiyatları |
| `src/data/apps.json` | Uygulamalar, sürümleri, bellek kullanımları |
| `src/data/orders.json` | Pazardaki özel siparişler |
| `src/data/proxies.json` | Haritadaki proxy sunucuları ve takibi oyalama süreleri |
| `src/data/balance.json` | Diğer denge sayıları |

Arayüz metinleri `src/i18n/tr.json` ve `src/i18n/en.json` dosyalarında aynı anahtarlarla durur; hikâye metinleri görevin yanında `[Türkçe, İngilizce]` diye yazılır. Veriler açılışta şemayla doğrulanır.

Kod yapısı, kurallar ve varsayımlar: [docs/PLAN.md](docs/PLAN.md)

Videoların, şehrin ve seslerin nasıl üretildiği: [tools/README.md](tools/README.md)
