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

## Prototip için yapılan varsayımlar

- **Fiyatlar geçicidir.** Dört ayrı donanım parçası, tasarımdaki tek kalem donanım yükseltmesinin yerini aldı; bölüm ekonomisi yeniden hesaplanmadı. Testler yalnızca iki işin de yükseltmesiz bitirilebildiğini ve her yükseltmenin izi azalttığını kanıtlar.
- **İz sınırları 35 ve 62.** Tasarımda iz 100'de dolar, ama ilk işlerde oyuncu bu sınırda yakalanma riskini hissetmez.
- **Radyo açık başlar.** İlk işte belleğin dolmasını sağlar ve kuralı öğretir.
- **İndirme de iz bırakır**, çalışan bir uygulamanın yarısı kadar.
- **Katmanlar dıştan içe, sırayla geçilir.** Yanlış uygulama iz bırakmaz, oyun doğrusunu söyler.
- **Bağlantı kesilince geçilen katmanlar sıfırlanır.** Dosyayı almadan çıkmanın para cezası yoktur.
- **Biten iş tekrar oynanabilir**, ödülün %20'sini verir ve ceza kesmez.
- **Sekme gizlenince oyun kendiliğinden duraklar.**

## Prototipte olmayanlar

Araç pazarı, kayıt sistemi (sayfa yenilenince oyun baştan başlar), topluluklar, haberler, videolar, ses, kod düzenleme ve diğer görevler. Bunlar prototip onaylandıktan sonra eklenir.
