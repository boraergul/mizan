# Kod Adı

Tarayıcıda oynanan, tek oyunculu, hikâyeli bir hacking oyunu. Oyundaki bütün şirketler, kişiler, adresler ve açıklar kurgusaldır; oyun hiçbir gerçek sisteme bağlanmaz.

Dokuz yıl önce şehir on bir gün karanlıkta kaldı. Işıklar geri geldiğinde Deniz hiçbir kayıtta yoktu. Şimdi onun eski cihazı sende ve ilk iş postanda. Hikâye 13 Kasım'da başlar, 28 Ocak gecesi biter.

- Dokuz bölümde 64 ana görev, 9 topluluk görevi, hikâyeden sonra sınırsız sözleşme
- Güvenlik duvarı, kimlik, kayıt, şifreleme ve NAC katmanları; EDR, takip, honeypot, WAF, SIEM, SOAR, Bekçi, küme, yedek düğüm ve hat kesici
- Masaüstünden 8 işlemcili, 16 bellek yuvalı, fiberli sunucu kabinine büyüyen üç boyutlu bilgisayar; her yükseltme başka görünür
- 20 uygulama, araç pazarı ve siparişler
- Her parçanın ve yazılımın kartında ne işe yaradığı, neden gerektiği ve yükseltince ne değiştiği
- Arşiv’de, hikâye ilerledikçe güncellenen Kişiler ekranı; postada gönderenin adına basınca kartı açılır
- Her işte yeniden kurulan proxy rotası: türler bölümden bölüme değişir, kullanılan yorulur, takibin ulaştığı kapanır, Pazar’dan özel proxy alınır
- İç katmanları ve dosyaları her görevde başka sırada gelen hedefler; yanlış araç ve yanlış dosya iz bırakır
- 15 hikâye seçimi, üç topluluk, iki final, üç zorluk; haberler verilen kararları anar
- Neon cam arabirimi: arkada iz arttıkça soğuk ışığa dönen yağmurlu şehir
- On dört video ve dokuz bölüm açılışı, Türkçe ve İngilizce konuşmalar
- Üç istasyon ve 11 parçalı radyo, bölüm başlarında liman telsizi, ayrıntılı ses ayarları

Oyna: https://boraergul.github.io/mizan/ (`main`’e her birleşmede kendiliğinden güncellenir)

## Sürümler

Sürüm numarası başlangıç ekranında durur; tıklayınca yenilikler açılır. Yeni sürüm çıkarırken `src/data/releases.json` dosyasının başına bir kayıt eklenir ve `npm version <numara> --no-git-tag-version` çalıştırılır; ikisi ayrı düşerse birim testi, dolayısıyla yayın durur. Yeni özellik ortadaki, düzeltme sondaki numarayı artırır.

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
| `src/story/chapter1.ts` … `chapter9.ts` | Ana görevler: katmanlar, dosyalar, seçimler ve iki dilde metinleri |
| `src/story/factions.ts` | Topluluk görevleri |
| `src/story/news.ts`, `endings.ts`, `videos.ts` | Haberler, son sözler, videoların altyazıları |
| `src/story/people.ts` | Kişiler ekranının kartları ve hangi görevden sonra değiştikleri |
| `src/story/radio.ts` | Radyo istasyonları, parçalar, anonslar ve liman telsizi |
| `src/data/hardware.json` | Dört kasa; her birinin anakart, işlemci, bellek, ethernet ve fiber seviyeleri, fiyatları. Kartlardaki etki satırı `src/core/effects.ts` içinde hesaplanır, gerekçeler sözlüklerdeki `why.*` ve `apps.why.*` anahtarlarındadır |
| `src/data/apps.json` | Uygulamalar, sürümleri, bellek kullanımları |
| `src/data/orders.json` | Pazardaki özel siparişler |
| `src/data/proxies.json` | Haritadaki proxy sunucuları ve yerleri; türleri `balance.json` içindedir |
| `src/data/releases.json` | Sürümler ve oyuncuya görünen yenilikler, iki dilde |
| `src/data/balance.json` | Diğer denge sayıları |

Arayüz metinleri `src/i18n/tr.json` ve `src/i18n/en.json` dosyalarında aynı anahtarlarla durur; hikâye metinleri görevin yanında `[Türkçe, İngilizce]` diye yazılır. Veriler açılışta şemayla doğrulanır.

Kod yapısı, kurallar ve varsayımlar: [docs/PLAN.md](docs/PLAN.md)

Videoların, şehrin ve seslerin nasıl üretildiği: [tools/README.md](tools/README.md)
