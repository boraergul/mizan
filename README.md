# Kod Adı

Tarayıcıda oynanan, tek oyunculu, hikâyeli bir hacking oyunu. Oyundaki bütün şirketler, kişiler, adresler ve açıklar kurgusaldır; oyun hiçbir gerçek sisteme bağlanmaz.

Şu an yalnızca tek görevlik prototip var: hedefi tara, modüllerden aracını kur, bağlan, iz dolmadan doğru yedeği alıp çık.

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

## Görevi değiştirmek

Görev `src/data/mission.json` içindedir: katmanlar, iz sınırı, oyuncunun modülleri, dosyalar ve aranan dosya. Metinler `src/i18n/tr.json` ve `src/i18n/en.json` dosyalarında aynı anahtarlarla durur. Denge sayıları `src/data/balance.json` içindedir. Veriler açılışta şemayla doğrulanır.

Kod yapısı ve prototipte yapılan varsayımlar: [docs/PLAN.md](docs/PLAN.md)
