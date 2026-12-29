# Kod yapısı ve kurallar

Hikâye, dünya ve tasarım gerekçeleri tasarım dokümanındadır. Bu dosya kodun nasıl kurulduğunu ve hangi varsayımların yapıldığını anlatır.

## Yapı

| Klasör | İçerik |
| --- | --- |
| `src/core` | Kurallar. Arayüzü, saati ve rastgeleliği bilmez; aynı girdi aynı sonucu verir |
| `src/data` | Denge sayıları, donanım, uygulamalar, proxy'ler, siparişler |
| `src/story` | Görevler, haberler, son sözler ve video yazıları, iki dilde |
| `src/i18n` | Arayüz metinleri |
| `src/ui` | React arayüzü. `scene.ts` bilgisayarı Three.js ile, `City.tsx` arkadaki şehri, `public/city` içindeki iki resimden canvas ile kurar; `Player.tsx` videoları oynatır; `sound.ts` ortam ve kısa sesleri, `broadcast.ts` radyoyu çalar |
| `tests/e2e` | Oyunu tarayıcıda oynayan testler; `story.spec.ts` ilk ekrandan son söze kadar bütün hikâyeyi bitirir |

Kurallar tek bir fonksiyondan geçer: `reduce(durum, eylem)` yeni durumu ve olayları döndürür. Zaman da bir eylemdir (`tick`). Olaylar metin değil anahtar taşır; bu yüzden dil değişince shell'deki eski satırlar da çevrilir.

## Ekran akışı

Başlangıç ekranı → açılış videosu → giriş (kod adı ve zorluk) → masaüstü. Kaydı olan oyuncu "Devam et" ile doğrudan girişe gelir. Görev raporu kapanınca, görevin videosu varsa oynar. Final videosunun ardından son sözler gelir; oyuncu isterse şehre dönüp sözleşmelerle sürdürür.

## Bilgisayar ve uygulamalar

- **Bellek:** Her uygulama çalıştığı sürece bellek kullanır. Sığmayan uygulama açılmaz.
- **İşlemci:** Katman geçme süresini böler. Kısa süre daha az iz demektir.
- **Ethernet kartı:** İndirme süresini belirler (MB × 8 / Mb/sn).
- **Anakart:** Takılabilecek en yüksek parça seviyesini belirler.
- **Tünel** açık kaldıkça bağlantı sürer; diğer geçiş uygulamaları işi bitince kapanır. Yardımcılar açık kaldıkça çalışır.
- Bağlıyken parça ve sürüm değiştirilemez.

## Savunmalar

| Seviye | Savunma | Kuralı | Karşılığı |
| --- | --- | --- | --- |
| 1 | Güvenlik duvarı, kimlik | Sırayla geçilen katmanlar | Tünel, Kırıcı |
| 3 | Kayıt | Katman | Temizleyici |
| 6 | EDR | Uzun çalışan uygulamayı kapatır, 5 iz ekler | Kılıf ya da hızlı işlemci |
| 8 | Takip | İz eşiğinde başlar, proxy zincirini geriye izler | Zincir, Gözcü |
| 10 | Honeypot | Dokunana 20 iz | Belgeleri okumak, Dedektör |
| 13 | Şifreleme | Katman | Çözücü |
| 15 | WAF | Tanıdığı biçimdeki parola denemesini durdurur, 6 iz | Çevirici ve doğru biçim |
| 20 | NAC | Katman | Taklitçi |
| 21 | Ara makine | Doğru makineye atlanmadan sonraki katman geçilmez, yanlışı 10 iz | Belgeleri okumak |
| 22 | SIEM | 12 saniye içinde geçilen iki katmana 8 iz | Beklemek ya da Geciktirici |
| 27 | Bekçi | Son işte kullanılan uygulamalar 1,5 kat iz bırakır | İki imza yenileme hakkı |
| 29 | SOAR | İz eşiğinde 15 saniyede bağlantıyı keser | Az iz bırakmak, Oyalayıcı (45 sn) |

## Para

- Bölüm ödülleri 100, 180, 320, 580, 1050 ve 1900 ₵. Topluluk görevi %75, sözleşme %40, tekrar oynanan iş %20 öder. Hikâye bitince sözleşmeler tam öder.
- Yakalanmanın cezası ödülün %25'idir; bakiye sıfırın altına inmez.
- Pazardaki araç her hikâye işinden sonra ödülün %25'i kadar satar, her satışta %10 değer kaybeder, yeni sürümle toparlar.
- Her bölümün bir siparişi vardır ve ödülün yarısını öder.
- `src/core/testkit.ts` içindeki otomatik oyuncu bütün hikâyeyi oynar. Hiç yakalanmayan oyuncunun ek işe ihtiyacı olmaz. Her görevde bir kez yakalanan ve aracını satmayan oyuncu bütün oyunda 6 ek iş yapar, en çok 4'ü arka arkaya gelir.

## Tüyolar ve kayıt

Yakalanan oyuncu raporda nedenini ve çaresini görür (`src/core/hints.ts`). Aynı işte her yakalanmada bir tüyo daha açılır, üçüncüde çözüm yolu yazılır. Kazanılanlar tarayıcının `localStorage` alanına yazılır; açık bağlantı kaydedilmez. Prototipin kayıtları yeni hikâyedeki karşılığına taşınır.

## Varsayımlar

- **Sınır 100, ilk görevlerde daha düşük.** Oyuncu yakalanma riskini en baştan hisseder.
- **Radyo açık başlar.** İlk işte belleği doldurur ve kuralı öğretir. Yayını hoparlörden çalar; bellek için kapatılınca yayın cep radyosundan kısık sürer. Üç istasyon ve 11 parça `src/story/radio.ts` içindedir; iki parçada bir sunucu konuşur. Bağlantıda iz arttıkça radyo geri çekilir, gerilim müziği girer.
- **Ses ve videoların adresi sürümlüdür.** Derleme `public` içindeki dosyaların özetini adrese ekler (`src/ui/media.ts`). Bir ses değişince adresi de değişir, tarayıcı eskisini önbellekten çalamaz.
- **Şehir iki resimdir.** `sicak.webp` olağan gece, `soguk.webp` Mizan'ın ışığı. İz oranı kadar pencere, hep aynı sırayla soğuğa döner. İlan panoları iki resimde aynıdır; değişirse `tools/city/grade.py` içindeki dikdörtgenler de değişmelidir.
- **Arabirim neon camdır.** Renkler ve kesik köşeler `styles.css` başındaki değişkenlerdedir. Kesik köşe `clip-path` ile yapılır; bu yüzden düğmelerin odak çizgisi içeriden çizilir. Camgöbeği arabirim, kehribar oyuncu, soğuk beyaz Mizan, pembe kırmızı yalnız tehlikedir.
- **Videolardaki ekran yazıları sonradan yazılır.** Blender ekranı yalnız ışıtır; `tools/video/screens.py` yazıyı, `compose.py` da yerini ve örtüşmesini çizer. Ara kareler uzaklık haritasıyla kurulur, bu yüzden yazı bükülmez.
- **Videolardaki şehir, oyunun arkasındaki şehirdir.** `tools/city/film.py` iki saniyede bir kare ve uzaklığını çizer; `cityshot.py` ara kareleri kurar. Sönen pencereler, soğuk ışık dalgası, trafik ve kepenkler dünyadaki yerlerine göre sonradan boyanır; kepenkler için sokak açık ve kapalı iki kez çizilir. Mizan'dan önceki sahnede kule yoktur, finalde kule sönüktür. Oda penceresinden aynı şehir görünür.
- **Sürekli gürültü tabanı olan ses kullanılmaz.** Yağmur tek tek damlalardan kurulur; Körfez FM parçalarında bant hışırtısı ve yağmur katmanı yoktur. Yağmurun sesi yalnız kendi kanalından gelir.
- **Ses ayarları ayrı kanallardır.** Genel ses, radyo (%60), müzik, video konuşmaları, yağmur ve efektler ayrı ayarlanır (`src/ui/SoundPanel.tsx`); 11 parçadan istenen seçilir. Bağlantı sürerken pencere açılınca oyun duraklar.
- **Katmanlar dıştan içe geçilir.** Yanlış uygulama iz bırakmaz, oyun doğrusunu söyler.
- **Bağlantı kesilince geçilen katmanlar sıfırlanır.** Dosyayı almadan çıkmanın para cezası yoktur.
- **Topluluğa giriş iki yakın seçim ister** ve üyelik ancak bölüm başında değişir.
- **Sekme gizlenince oyun duraklar.**

## Olmayanlar

Oyuncunun kod düzenlemesi, görevlere bağlı yan karakter konuşmaları ve Steam sürümü.
