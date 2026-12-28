# Kod Adı

Tarayıcıda oynanan, tek oyunculu, hikâyeli bir hacking oyunu. Oyundaki bütün şirketler, kişiler, adresler ve açıklar kurgusaldır; oyun hiçbir gerçek sisteme bağlanmaz.

Şu an dört hikâye seviyesi ve ardından sınırsız üretilen işler var: işi postadan al, shell'den hedefe bağlan, uygulamalarını belleğe sığdır, iz dolmadan doğru dosyayı indirip çık. Kazandığın parayla bilgisayarının parçalarını ve uygulamalarını yükselt.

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
| `src/data/missions.json` | Hikâye görevleri: katmanlar, iz sınırı, dosyalar ve aranan dosya |
| `src/data/hardware.json` | Anakart, işlemci, bellek ve ethernet kartı seviyeleri, fiyatları |
| `src/data/apps.json` | Uygulamalar, sürümleri, bellek kullanımları |
| `src/data/proxies.json` | Haritadaki proxy sunucuları ve takibi oyalama süreleri |
| `src/data/balance.json` | Diğer denge sayıları |

Metinler `src/i18n/tr.json` ve `src/i18n/en.json` dosyalarında aynı anahtarlarla durur. Veriler açılışta şemayla doğrulanır.

Kod yapısı ve prototipte yapılan varsayımlar: [docs/PLAN.md](docs/PLAN.md)
