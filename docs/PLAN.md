# Kod yapısı ve kurallar

Hikâye, dünya ve tasarım gerekçeleri tasarım dokümanındadır. Bu dosya kodun nasıl kurulduğunu ve hangi varsayımların yapıldığını anlatır.

## Yapı

| Klasör | İçerik |
| --- | --- |
| `src/core` | Kurallar. Arayüzü, saati ve rastgeleliği bilmez; aynı girdi aynı sonucu verir |
| `src/data` | Denge sayıları, donanım, uygulamalar, proxy'ler, siparişler |
| `src/story` | Görevler, haberler, son sözler ve video yazıları, iki dilde |
| `src/i18n` | Arayüz metinleri |
| `src/ui` | React arayüzü. `scene.ts` ile `machine/` bilgisayarı Three.js ile, `City.tsx` arkadaki şehri, `public/city` içindeki iki resimden canvas ile kurar; `Player.tsx` videoları oynatır; `sound.ts` ortam ve kısa sesleri, `broadcast.ts` radyoyu çalar |
| `tests/e2e` | Oyunu tarayıcıda oynayan testler; `story.spec.ts` ilk ekrandan son söze kadar bütün hikâyeyi bitirir |

Kurallar tek bir fonksiyondan geçer: `reduce(durum, eylem)` yeni durumu ve olayları döndürür. Zaman da bir eylemdir (`tick`). Olaylar metin değil anahtar taşır; bu yüzden dil değişince shell'deki eski satırlar da çevrilir.

## Ekran akışı

Başlangıç ekranı → açılış videosu → giriş (kod adı ve zorluk) → masaüstü. Kaydı olan oyuncu "Devam et" ile doğrudan girişe gelir. Görev raporu kapanınca, görevin videosu varsa oynar. Yeni bir bölüm başlıyorsa ardından bölüm açılışı gelir (`ChapterCard.tsx`, metinleri `src/story/chapters.ts`); oyun o sırada beklemededir. Final videosunun ardından son sözler gelir; oyuncu isterse şehre dönüp sözleşmelerle sürdürür.

## Bilgisayar ve uygulamalar

- **Bellek:** Her uygulama çalıştığı sürece bellek kullanır. Sığmayan uygulama açılmaz.
- **Kasa:** Dört makine sırayla alınır: masaüstü (1 işlemci, 4 yuva), iş istasyonu (19. seviye; 2, 4), sunucu (34. seviye; 4, 8), kabin (50. seviye; 8, 16). Yeni kasa ilk parçalarıyla gelir. Eskisi ödenen paranın %40'ına sayılır, en çok yeni kasanın yarısı kadar.
- **İşlemci:** Katman geçme süresini böler. Kısa süre daha az iz demektir. Aynı işteki n işlemci 1 + 0,7 × (n − 1) kat hızlıdır.
- **Ethernet ve fiber:** İndirme süresini belirler (MB × 8 / Mb/sn). Dosya takılı en hızlı karttan iner; fiber daha hızlı ama daha gürültülüdür (0,5 yerine 0,8).
- **Anakart:** Masaüstünde takılabilecek en yüksek parça seviyesini belirler. Öbür kasalarda tektir.
- **Sığmayan sürüm satılmaz:** Tünel ile en büyük geçiş uygulaması birlikte belleğe sığmalıdır (`leastRam`). Yoksa parasız kalan oyuncu kilitlenirdi.
- **Kapılar:** Bir katmanın 2-8 kapısı olabilir. Kapılar tek tek geçilir; Dağıtıcı açıkken işlemciler kapılara bölünür ve her kapı uygulamanın bir kopyası kadar bellek ister.
- **Tünel** açık kaldıkça bağlantı sürer; diğer geçiş uygulamaları işi bitince kapanır. Yardımcılar açık kaldıkça çalışır.
- Bağlıyken parça ve sürüm değiştirilemez.
- **Açıklamalar:** Bilgisayar penceresinde her parçanın, Uygulamalar penceresinde her yazılımın kartında tek satır etki yazar. Kart açılınca neden gerektiği ve yükseltince ne değişeceği görünür. Etkiler `src/core/effects.ts` içinde kurallardan hesaplanır. Gerekçeler elle yazılır (`why.*`, `apps.why.*`); donanım gerekçelerindeki sayıları `effects.test.ts` denetler, denge değişince ikisi birlikte düzeltilir.

## Bölümler ve hikâye

| Bölüm | Ana görev | Yeni kural ve makine | Hikâyede olan |
| --- | --- | --- | --- |
| 1. İlk Bağlantı | 5 | Masaüstü, bellek, ilk üç katman | Deniz'in aracı çalışır, içinde imzası vardır |
| 2. Mahalle Ağı | 6 | EDR, takip, honeypot, pazar | Aynı imza Mizan'ın sisteminde, dünkü tarihle çıkar |
| 3. Veri Pazarı | 7 | Şifreleme, WAF, Sessiz Hat | Uydurma kayıtların işareti bulunur: UY. Deniz'in silinen kaydı satılıktır |
| 4. Kurumsal Ağ | 7 | İş istasyonu, NAC, ara makine, SIEM, iki kapılı küme | Silme emrinin altında Bekçi'nin adı vardır |
| 5. Karşı Taraf | 8 | Bekçi, SOAR | Bekçi, adını kendi silen Deniz'dir |
| 6. Eski Merkez | 8 | Sunucu, dört kapılı küme, yedek düğüm | Kardeşler kapıda buluşur; düzeltilen satırı şehir dışındaki bir ayna sekiz saniyede siler |
| 7. Omurga | 8 | Fiber, hat kesici | Sekiz aynanın yeri bulunur, Kesinti'nin planlı olduğu anlaşılır |
| 8. Ayna | 8 | Kabin, altı ve sekiz kapılı küme | Sekiz ayna aynı anda susar; ilk uydurma kaydın altında kurul başkanının imzası çıkar |
| 9. Sıfır Noktası | 7 | Bütün savunmalar birlikte | Elif'in itirafı, Kurul Başkanı'nın teklifi ve son seçim: şehrin gerçeği ya da Deniz'in adı |

İş istasyonu, sunucu ve kabin 19, 34 ve 50. seviyede satışa çıkar; bunlar 4, 6 ve 8. bölümlerin ilk görevleridir. Görev metinleri `src/story/chapter1.ts` … `chapter9.ts`, haberler `news.ts`, son sözler `endings.ts` içindedir.

## Savunmalar

| Seviye | Savunma | Kuralı | Karşılığı |
| --- | --- | --- | --- |
| 1 | Güvenlik duvarı, kimlik | Sırayla geçilen katmanlar | Tünel, Kırıcı |
| 3 | Kayıt | Katman | Temizleyici |
| 6 | Karışık katmanlar | İçteki katmanların sırası hedefe göre değişir, uymayan uygulama 4 iz | Taramayı ve Hedef listesini okumak |
| 6 | EDR | Uzun çalışan uygulamayı kapatır, 5 iz ekler | Kılıf ya da hızlı işlemci |
| 8 | Takip | İz eşiğinde başlar, proxy zincirini geriye izler; ulaştığı proxy yanar | Zincir, Gözcü |
| 10 | Honeypot | Dokunana 20 iz | Belgeleri okumak, Dedektör |
| 13 | Şifreleme | Katman | Çözücü |
| 15 | WAF | Tanıdığı biçimdeki parola denemesini durdurur, 6 iz | Çevirici ve doğru biçim |
| 20 | NAC | Katman | Taklitçi |
| 21 | Ara makine | Doğru makineye atlanmadan sonraki katman geçilmez, yanlışı 10 iz | Belgeleri okumak |
| 22 | SIEM | 12 saniye içinde geçilen iki katmana 8 iz | Beklemek ya da Geciktirici |
| 23 | Küme | Katmanın bütün kapıları 12-20 saniye içinde geçilmezse geçilenler yeniden kapanır | Çok işlemci, Dağıtıcı, Eşleyici |
| 27 | Bekçi | Son işte kullanılan uygulamalar 1,5 kat iz bırakır | İki imza yenileme hakkı |
| 29 | SOAR | İz eşiğinde 15 saniyede bağlantıyı keser | Az iz bırakmak, Oyalayıcı (45 sn) |
| 36 | Yedek düğüm | Katmanlar arasında 25 saniye boş durulursa son katman yeniden kapanır | Uygulamaları önceden hazırlamak |
| 43 | Hat kesici | İz eşiğinde indirmeyi 10 kat yavaşlatır | Çift Hat, az iz |

## Para

- Bölüm ödülleri 100, 180, 320, 580, 1050, 1900, 4000, 6100 ve 8000 ₵. Topluluk görevi %75, sözleşme %40, tekrar oynanan iş %20 öder. Hikâye bitince sözleşmeler tam öder.
- Yakalanmanın cezası ödülün %25'idir; bakiye sıfırın altına inmez.
- Pazardaki araç her hikâye işinden sonra ödülün %25'i kadar satar, her satışta %10 değer kaybeder, yeni sürümle toparlar.
- Her bölümün bir siparişi vardır ve ödülün yarısını öder.
- `src/core/testkit.ts` içindeki otomatik oyuncu bütün hikâyeyi oynar. Bir işi, 5 saniye fazla okuyunca da geçiyorsa geçmiş sayar. Hiç yakalanmayan oyuncu bütün oyunda 2 ek iş yapar. Her görevde bir kez yakalanan ve aracını satmayan oyuncu 20 ek iş yapar, en çok 4'ü arka arkaya gelir. Topluluğa giren ve aracını satan oyuncu 3 ek iş yapar.

## Tüyolar ve kayıt

Yakalanan oyuncu raporda nedenini ve çaresini görür (`src/core/hints.ts`). Aynı işte her yakalanmada bir tüyo daha açılır, üçüncüde çözüm yolu yazılır. Kazanılanlar tarayıcının `localStorage` alanına yazılır; açık bağlantı kaydedilmez. Eski kayıtlar yeni hikâyedeki karşılığına taşınır. Kayıt sürümü 3'tür: sürüm 2'de 33. görevi geçmiş kayıt 6. bölümün başına gelir; parası, uygulamaları ve parçaları kalır, uygulamaları sığmıyorsa makinesi bedava büyür.

## Sürümler

- Oyunun sürümü `src/data/releases.json` içindeki ilk kayıttır. `package.json` ve `package-lock.json` aynı numarayı taşır; birim testi denetler.
- Oyuncunun göreceği yeni bir şey ortadaki numarayı, düzeltme sondakini artırır. Tam numara (1.0.0) ne zaman verileceğine Bora karar verir. 0.14.0 öncesi numaralar geriye dönük verildi: ortadaki sayı o işin PR numarasıdır.
- Her kayıt, yazan oyunun sürümünü taşır (`game`). Kayıt biçiminin sürümü (`version`, şimdi 3) ayrıdır ve yalnız biçim değişince artar.
- **Eski kayıt** yeni sürüme taşınır. Damgasız kayıt eskidir.
- **Daha yeni sürümün kaydı** açılmaz ve ezilmez: önbellekte kalmış eski sayfa bilmediği uygulamaları silerdi. Oyuncu sayfayı yenilemeye çağrılır. Oyun açıkken başka sekmede yeni sürüm oynanırsa eski sekme de ilk kayıtta başlangıç ekranına döner. Yama numarası sayılmaz.
- **Okunamayan kayıt** söylenir. İki durumda da kayıt, oyuncu yeni oyunu iki kez onaylayınca silinir.
- Yayın geri alınacaksa eski kod daha büyük bir numarayla çıkarılır; yoksa oyuncuların kayıtları "daha yeni" sayılır.

## Varsayımlar

- **Sınır 100, ilk görevlerde daha düşük.** Oyuncu yakalanma riskini en baştan hisseder.
- **Radyo açık başlar.** İlk işte belleği doldurur ve kuralı öğretir. Yayını hoparlörden çalar; bellek için kapatılınca yayın cep radyosundan kısık sürer. Üç istasyon ve 11 parça `src/story/radio.ts` içindedir; iki parçada bir sunucu konuşur. Bağlantıda iz arttıkça radyo geri çekilir, gerilim müziği girer.
- **Ses ve videoların adresi sürümlüdür.** Derleme `public` içindeki dosyaların özetini adrese ekler (`src/ui/media.ts`). Bir ses değişince adresi de değişir, tarayıcı eskisini önbellekten çalamaz.
- **Çok kapılı katman zayıf yazılır.** Dört ve daha çok kapılı katmanın gücü bölümünkinden bir iki seviye düşüktür; yoksa tek başına iz sınırının yarısını doldurur.
- **Her parça seviyesi farklı görünür.** `src/ui/machine/desk.ts` masaüstünü ve iş istasyonunu, `server.ts` sunucuyu ve kabini kurar; `kit.ts` ortak parçalardır. Yeni parça eklenince görünümü de eklenir.
- **6, 7 ve 8. bölümlerin son videoları konuşmasızdır.** Oyunun kendi makine sahneleriyle `tools/machine` içinde çizilir; bu yüzden makineler oyundakiyle aynıdır.
- **Şehir iki resimdir.** `sicak.webp` olağan gece, `soguk.webp` Mizan'ın ışığı. İz oranı kadar pencere, hep aynı sırayla soğuğa döner. İlan panoları iki resimde aynıdır; değişirse `tools/city/grade.py` içindeki dikdörtgenler de değişmelidir.
- **Arabirim neon camdır.** Renkler ve kesik köşeler `styles.css` başındaki değişkenlerdedir. Kesik köşe `clip-path` ile yapılır; bu yüzden düğmelerin odak çizgisi içeriden çizilir. Camgöbeği arabirim, kehribar oyuncu, soğuk beyaz Mizan, pembe kırmızı yalnız tehlikedir.
- **Bölüm açılışı kayda yazılmaz.** Yeni oyunda ve bölüm sonu videosundan sonra bir kez görünür; dönen oyuncu ancak o video yarım kaldıysa yeniden görür. Resmi, var olan bir videonun kapağıdır.
- **Ayakta duran kişiler tek parça paltodur.** `sets.py` içindeki `figure()` parçaları tek kumaş gibi kaynaştırır; yüz hiç görünmez.
- **Videolardaki ekran yazıları sonradan yazılır.** Blender ekranı yalnız ışıtır; `tools/video/screens.py` yazıyı, `compose.py` da yerini ve örtüşmesini çizer. Ara kareler uzaklık haritasıyla kurulur, bu yüzden yazı bükülmez.
- **Videolardaki şehir, oyunun arkasındaki şehirdir.** `tools/city/film.py` iki saniyede bir kare ve uzaklığını çizer; `cityshot.py` ara kareleri kurar. Sönen pencereler, soğuk ışık dalgası, trafik ve kepenkler dünyadaki yerlerine göre sonradan boyanır; kepenkler için sokak açık ve kapalı iki kez çizilir. Mizan'dan önceki sahnede kule yoktur, finalde kule sönüktür. Oda penceresinden aynı şehir görünür.
- **Yağmur gerçek bir kayıttır.** Kodla üretilen damlalar iki kez beğenilmedi; yerine cama yağan yağmurun CC0 kaydı geldi (`tools/audio/kaynak`). Kayıt yumuşak geçişlerle 48 saniyeye uzatılır, tiz hışırtısı ve uğultusu kısılır; videolardaki yağmur da aynıdır. Körfez FM parçalarında bant hışırtısı ve yağmur katmanı yoktur.
- **Deniz ilk işten sonra tanıtılır.** `songece` videosu Kesinti'nin son gecesini gösterir: oyuncu doğu hattında, Deniz çekirdekte, aralarında telsiz. Kardeşliği ve aracı Deniz'in yazdığını söylemez; ikisi de kendi görevinde öğrenilir, birim testi bunu korur.
- **Liman telsizi bölüm başında bir kez konuşur.** 3. bölümden sonra açılış ekranı kapanınca proxy'lerin yeni türlerini okur (`src/ui/Harbour.tsx`, yazılar `src/story/radio.ts`). O sırada radyo kısılır; bağlantı kurulunca susar. Sesler kayıtlı olduğu için `kindsIn` değişirse test uyarır ve sesler yeniden üretilir.
- **Kısa seslerin anlamı ayrıdır.** Yanlış dosya, yanan proxy ve kaybolan özel proxy ayrı duyulur; proxy sesleri raporun sesi bitince gelir (`src/ui/sound.ts`).
- **Yağmur kapalı başlar.** Oyuncu radyonun yanındaki düğmeyle açar. Eski ayarda %100’de duran yağmur bir kez kapatılır (`revision`, `src/ui/settings.ts`).
- **Pencereden yapılan iş o pencerede biter.** Pazarda geliştirilen uygulamanın fiyatı, sonucu ve siparişe etkisi Pazar’da yazar. Neden yazılamadığını `developProblem` söyler; kural da aynı fonksiyonu kullanır.
- **Ses ayarları ayrı kanallardır.** Genel ses, radyo (%60), müzik, video konuşmaları, yağmur ve efektler ayrı ayarlanır (`src/ui/SoundPanel.tsx`); 11 parçadan istenen seçilir. Bağlantı sürerken pencere açılınca oyun duraklar.
- **Katmanlar dıştan içe geçilir.** Güvenlik duvarı hep dıştadır, çünkü Tünel bağlantıyı açık tutar. İçteki katmanların sırası 2. bölümden sonra görev kimliğinden üretilen sabit bir karışımdır (`src/core/order.ts`); seviye ve kapı sayısı katmanla birlikte taşınır, çünkü metinler “kayıt katmanında altı kapı” diye anlatır.
- **Yanlış uygulama 4 iz bırakır** ve doğrusunun adı söylenmez. 1. bölümde bedeli yoktur, adı da söylenir. Yanlış kararların izi Hikâye zorluğunda yarısıdır (`penaltyOf`).
- **Hızlı düğmeler sıradaki uygulamayı ele vermez.** 2. bölümden sonra kurulu bütün geçiş uygulamaları sabit sırada durur.
- **Bağlantı kesilince geçilen katmanlar sıfırlanır.** Dosyayı almadan çıkmanın para cezası yoktur.
- **Rota her işte yeniden kurulur.** Zincir en çok dört duraktır, iş kabul edilince boşalır. Üç tür vardır (`balance.proxyKinds`): hızlı 12 sn / %5, dengeli 18 sn / %15, dayanıklı 26 sn / %25 yavaşlatma. Altı şehir proxy’sinin türü her bölümde yeniden dağılır (`kindsIn`) ve Körfez haberlerinde yazar. Son başarılı işte kullanılan yorgundur, yarı süre dayanır; bu yüzden aynı rota iki iş üst üste en iyisi olamaz. Takibin hedeften gelirken ulaştığı ilk şehir proxy’si bir iş bitene kadar kapanır; yakalanan oyuncuya hep en az beş proxy kalsın diye aynı anda yalnız biri kapalıdır. Bağlantıyı kesmek bundan kurtarmaz.
- **Özel proxy Pazar’dan alınır.** Türünü oyuncu seçer, yorulmaz, takip ulaşırsa kaybolur, en çok iki tane tutulur. Fiyatı bölüm ödülünün %10, %15 ya da %25’idir. Zorunlu değildir: hiç almayan oyuncu hikâyeyi 4, her işte bir kez yakalanan 22 ek işle bitirir. Kayıt biçimi 3 olarak kaldı; eski kayıtta bu alanlar boş sayılır.
- **Tahmin pahalıdır, okumak bedavadır.** 2. bölümden sonra yanlış dosya `wrongFileTrace` (15), ikincisi 30, üçüncüsü 45 iz bırakır; Hikâye zorluğunda yarısı. 1. bölümde ceza yoktur, oyuncuya kural söylenir. Dosyalar `mixed` ile sabit ama göreve özel sıradadır, belgeler üstte durur. Doğru dosya dört dosyalı işlerde hiçbir sırada (ada göre dizince de) %35’i geçmez; yeni görev yazarken `files.test.ts` bunu denetler. Okumadan indiren oyuncu 64 görevin en çok 50’sini ilk denemede bitirir (ölçüm: 43-49), okuyan hepsini.
- **Kişiler ekranı yalnız öğrenileni söyler.** Kartlar `src/story/people.ts` içindedir: kişi ilk kez yazınca açılır, `after` görevi bitince metni değişir. Deniz’in kardeş olduğu 3. bölümden, Bekçi’nin kim olduğu 5. bölümden önce yazılmaz; testler denetler. Yeni göreve yeni gönderen yazılırsa kartı da eklenir. Sözleşmeleri hikâyedeki kişiler vermez.
- **Haberler seçimleri anar.** `src/story/news.ts` içindeki `when: [görev, seçenek]` alanı olan haber yalnız o kararı veren oyuncuya çıkar. Finalden sonra da iki haber gelir, hangi final seçildiyse onunkiler.
- **Hikâye 13 Kasım ile 28 Ocak arasında geçer.** 2. bölüm 28 Aralık'ta biter, son bakım gecesi 28 Ocak'tır (ayın son perşembesi). Yeni bir tarih yazılırken bu sıraya bakılır.
- **Son seçimin kuralı oyunda söylenir.** Aynalar susunca küçük satırlar kalır, ama bir insan elle yazılamaz: Defter doğum mührü ister, mühürler yalnız bir kez yazılabilen kopyadadır.
- **Topluluğa giriş iki yakın seçim ister** ve üyelik ancak bölüm başında değişir.
- **Sekme gizlenince oyun duraklar.**

## Olmayanlar

Oyuncunun kod düzenlemesi, görevlere bağlı yan karakter konuşmaları ve Steam sürümü.
