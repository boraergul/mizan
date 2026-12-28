# Prototip planı

Prototip tek soruyu yanıtlar: oyuncu, hedefe uygun aracı kendi başına kurabiliyor mu ve bundan keyif alıyor mu?

**Geçme ölçütü:** 5 test oyuncusundan en az 4'ü yardım almadan ilk uygun aracını kurar. Görev raporundaki "Oyuncu testi ölçümü" bölümü, aracın kaçıncı saniyede kurulduğunu, bağlı kalınan süreyi ve bağlanma sayısını gösterir.

## Yapı

| Klasör | İçerik |
| --- | --- |
| `src/core` | Kurallar. Arayüzü, saati ve rastgeleliği bilmez; aynı girdi aynı sonucu verir |
| `src/data` | Denge sayıları, modüller ve görev |
| `src/i18n` | Türkçe ve İngilizce metinler |
| `src/ui` | React arayüzü |
| `tests/e2e` | Oyunu tarayıcıda baştan sona oynayan testler |

Kurallar tek bir fonksiyondan geçer: `reduce(durum, eylem)` yeni durumu ve olayları döndürür. Zaman da bir eylemdir (`tick`). Olaylar metin değil anahtar taşır; bu yüzden dil değişince terminaldeki eski satırlar da çevrilir.

## Prototip için yapılan varsayımlar

- **İz sınırı 35.** Tasarımda iz 100'de dolar, ama 1. bölümde beklenen iz 26'dır ve oyuncu yakalanma riskini hissetmez. Bu görev, tasarımdaki "iz sınırı" kısıtını kullanır.
- **Modüller hazır verilir.** Mağaza yoktur; oyuncuda 1. seviye Kırıcı, Tünel ve Temizleyici bulunur, yuva sayısı 2'dir. Doğru ikiliyi seçmek bulmacanın kendisidir.
- **Katmanlar dıştan içe, sırayla geçilir.** Yanlış modül iz bırakmaz, oyun doğrusunu söyler.
- **İndirme 8 saniye sürer.** Yanlış yedeği indirmenin bedeli bu süredir.
- **Bağlantı kesilince geçilen katmanlar sıfırlanır.** Görevi bitirmeden çıkmanın para cezası yoktur.
- **Sekme gizlenince oyun kendiliğinden duraklar.**

## Prototipte olmayanlar

Mağaza, araç pazarı, kayıt sistemi, topluluklar, haberler, videolar, ses ve diğer görevler. Bunlar prototip onaylandıktan sonra eklenir.
