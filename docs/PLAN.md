# Prototip planı

Prototip tek soruyu yanıtlar: oyuncu, uygulamalarını bilgisayarının belleğine kendi başına sığdırıp hedefe girebiliyor mu ve bundan keyif alıyor mu?

**Geçme ölçütü:** 5 test oyuncusundan en az 4'ü yardım almadan ilk hedefin içine girer. Görev raporundaki "Oyuncu testi ölçümü" bölümü, içeri kaçıncı saniyede girildiğini, bağlı kalınan süreyi ve bağlanma sayısını gösterir.

## Yapı

| Klasör | İçerik |
| --- | --- |
| `src/core` | Kurallar. Arayüzü, saati ve rastgeleliği bilmez; aynı girdi aynı sonucu verir |
| `src/data` | Denge sayıları, donanım, uygulamalar ve görevler |
| `src/i18n` | Türkçe ve İngilizce metinler |
| `src/ui` | React arayüzü. `scene.ts` bilgisayarı Three.js ile, `City.tsx` şehri canvas ile çizer |
| `tests/e2e` | Oyunu tarayıcıda baştan sona oynayan testler |

Kurallar tek bir fonksiyondan geçer: `reduce(durum, eylem)` yeni durumu ve olayları döndürür. Zaman da bir eylemdir (`tick`). Olaylar metin değil anahtar taşır; bu yüzden dil değişince shell'deki eski satırlar da çevrilir.

## Bilgisayar ve uygulamalar

RAM yuvasına modül dizme kuralı kalktı. Modüller artık oyuncunun bilgisayarında çalışan uygulamalardır.

- **Bellek:** Her uygulama çalıştığı sürece bellek kullanır. Sığmayan uygulama açılmaz; oyuncu bir şeyi kapatır ya da belleği yükseltir.
- **İşlemci:** Katman geçme süresini böler. Kısa süre daha az iz demektir.
- **Ethernet kartı:** İndirme süresini belirler (MB × 8 / Mb/sn).
- **Anakart:** Takılabilecek en yüksek parça seviyesini belirler. 3. seviye parçalar 2. seviye anakart ister.
- **Tünel** açık kaldıkça bağlantı sürer. **Kırıcı** ve **Temizleyici** işi bitince kapanır. **Susturucu** açıkken çalışan işler %40 daha az iz bırakır.
- Bağlıyken parça ve sürüm değiştirilemez.

## Seviyeler

Her iş bir seviye açar. Yeni seviye yeni bir savunma, onu aşan bir uygulama ve daha fazla donanım ihtiyacı getirir.

| Seviye | Yeni savunma | Yeni uygulama | Donanım ihtiyacı |
| --- | --- | --- | --- |
| 1 | Güvenlik duvarı, Kimlik | Tünel, Kırıcı (hazır gelir) | 4 GB; Radyo kapanmalı |
| 2 | Kayıt | Temizleyici, Susturucu | 4 GB yeter |
| 3 | EDR: içeride 8 saniyeden uzun çalışanı kapatır | Kılıf | 8 GB bellek ya da 2,6 GHz işlemci |
| 4 | Takip: iz 30 olunca başlar, proxy zincirini geriye doğru izler | Zincir, Gözcü | 8 GB bellek |
| 5 | Honeypot: dokunana 20 iz ekler | Dedektör | 16 GB bellek kolaylaştırır |
| 6+ | Bu savunmaların birleşimleri, güçlenen katmanlar | Uygulamaların 3-6. sürümleri | 2. seviye anakart ve 3. seviye parçalar |

5. seviyeden sonraki işleri `src/core/contracts.ts` seviye numarasından üretir; aynı numara hep aynı işi verir ve işler bitmez. Zorluk 25. seviyeden sonra sabitlenir.

- Takip hedeften başlar, her proxy'yi kendi süresinde aşar ve oyuncuya ulaşınca yakalar.
- Her proxy 0,3 GB bellek kullanır ve indirme hızını 0,85 ile çarpar.
- Takibi yalnızca açık Gözcü gösterir. Gözcü kapalıysa oyuncu ancak yakalanınca öğrenir.

## Tüyolar

Yakalanan oyuncu raporda nedenini ve çaresini görür. Tüyo, izin nereden geldiğine göre seçilir (`src/core/hints.ts`). Aynı işte her yakalanmada bir tüyo daha açılır, üçüncüde çözüm yolu da yazılır. `tuyo` komutu son tüyoları yeniden gösterir.

## Kayıt

Kazanılanlar tarayıcının `localStorage` alanına kendiliğinden yazılır. Açık bağlantı kaydedilmez. Tarayıcı depolamaya izin vermiyorsa oyun kayıtsız sürer.

## Prototip için yapılan varsayımlar

- **Fiyatlar geçicidir.** Dört ayrı donanım parçası, tasarımdaki tek kalem donanım yükseltmesinin yerini aldı; bölüm ekonomisi yeniden hesaplanmadı. Simülasyonda her seviyede bir kez yakalanan oyuncu ilk 30 seviyede en çok 6 kez üst üste iş tekrarlar. Testler şunları kanıtlar: ilk iki iş parça yükseltmeden biter, 3. ve 4. seviye gereken donanım ya da uygulama olmadan bitmez, zorunlu uygulamalar ve 8 GB bellek işlerin parasıyla alınabilir.
- **İz sınırları 35, 62, 70 ve 100.** Tasarımda iz 100'de dolar, ama ilk işlerde oyuncu bu sınırda yakalanma riskini hissetmez.
- **Radyo açık başlar.** İlk işte belleğin dolmasını sağlar ve kuralı öğretir.
- **İndirme de iz bırakır**, çalışan bir uygulamanın yarısı kadar.
- **Katmanlar dıştan içe, sırayla geçilir.** Yanlış uygulama iz bırakmaz, oyun doğrusunu söyler.
- **Bağlantı kesilince geçilen katmanlar sıfırlanır.** Dosyayı almadan çıkmanın para cezası yoktur.
- **Seviye başına tek iş vardır.** Tasarımdaki bölümlerde her seviye birkaç işten oluşacak.
- **Biten iş tekrar oynanabilir**, ödülün %20'sini verir ve ceza kesmez.
- **Sekme gizlenince oyun kendiliğinden duraklar.**

## Prototipte olmayanlar

Araç pazarı, topluluklar, haberler, videolar, ses, kod düzenleme ve diğer görevler. Bunlar prototip onaylandıktan sonra eklenir.
