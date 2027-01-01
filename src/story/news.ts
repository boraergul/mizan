import { missions, proxies } from '../core/content';
import { kindsIn, type ProxyKind } from '../core/proxies';
import type { L } from './job';

/** Körfez'de olanlar; `after` görevi bitince görünür; `when` varsa yalnız o seçimi yapan oyuncuya. Bazıları oyuncuyla hiç ilgili değildir. */
export type News = { after: string | null; when?: readonly [job: string, option: string]; source: L; title: L; body: L };

const mizan: L = ['Mizan Haber', 'Mizan News'];
const fm: L = ['Körfez FM', 'Bay FM'];
const wall: L = ['Duvar yazısı', 'Graffiti'];
const city: L = ['Belediye', 'City notice'];

/** Bölüm değişince şehir proxy'lerinin türü de değişir; haber yeni dağılımı söyler. */
const proxyNews = [3, 4, 5, 6, 7, 8, 9].map((chapter): News => {
  const named = (kind: ProxyKind) => proxies.filter((_, i) => kindsIn(chapter)[i] === kind).map((p) => p.name);
  const [fast, mid, strong] = [named('hizli'), named('dengeli'), named('dayanikli')];
  return {
    after: missions.filter((m) => m.chapter === chapter - 1).at(-1)!.id,
    source: ['Liman telsizi', 'Harbour radio'],
    title: [`Proxy’ler el değiştirdi (${chapter}. bölüm)`, `Proxies changed hands (chapter ${chapter})`],
    body: [
      `Hızlı: ${fast.join(', ')}. Dengeli: ${mid.join(', ')}. Dayanıklı: ${strong.join(', ')}. Eski rotalarınıza güvenmeyin.`,
      `Fast: ${fast.join(', ')}. Balanced: ${mid.join(', ')}. Sturdy: ${strong.join(', ')}. Do not trust your old routes.`,
    ],
  };
});

const events: readonly News[] = [
  { after: null, source: mizan, title: ['Defter dokuz yaşında', 'The Ledger turns nine'], body: ['Kutlamalar Mizan Kulesi’nde yapılacak. Katılım zorunlu değildir, katılmayanlar not edilecektir.', 'Celebrations will be held at Mizan Tower. Attendance is not mandatory. Absences will be noted.'] },
  { after: 'okul', source: fm, title: ['Yağmur sürüyor', 'The rain continues'], body: ['Hava durumu bugün de aynı. Şemsiyenizi unuttuysanız üzülmeyin, muhtemelen hiç almamışsınızdır.', 'The forecast is the same as yesterday. If you forgot your umbrella, don’t worry, you probably never bought one.'] },
  { after: 'klinik', source: city, title: ['Kâğıt arşivler toplanıyor', 'Paper archives being collected'], body: ['Evinizdeki eski belgeleri teslim noktalarına bırakın. Defter’de zaten varlar.', 'Please leave old documents at a collection point. They are already in the Ledger.'] },
  { after: 'merkez', source: mizan, title: ['Eski ağ merkezi yıkılacak', 'Old network centre to be demolished'], body: ['Tarihi değeri olmadığı anlaşılan bina yıl sonunda yıkılacak. İçinde bir şey unutan varsa unutmuş sayılacak.', 'The building has been found to have no historical value. Anyone who forgot something inside will be considered to have forgotten it.'] },
  { after: 'ruhsat', source: fm, title: ['Kırk dükkân kapalı', 'Forty shops closed'], body: ['Çarşıda bu sabah ekmek kokusu yoktu. Kırk yıldır ilk kez.', 'There was no smell of bread in the market this morning, for the first time in forty years.'] },
  { after: 'carsi', source: mizan, title: ['Esnaf grevi sona erdi', 'Shopkeepers’ strike ends'], body: ['Esnaf, hiç yapmadığını iddia ettiği grevi bitirdi.', 'Shopkeepers have ended the strike they claim never happened.'] },
  { after: 'kredi', source: wall, title: ['Bankanın duvarında', 'On the bank’s wall'], body: ['“Benim notum kaç?”', '“What’s MY score?”'] },
  { after: 'sube', source: city, title: ['Kayıp kedi bulundu', 'Lost cat found'], body: ['Kepenk 17’nin ardında kalan kedi sağlıkla sahibine teslim edildi. Defter’de köpek olarak kayıtlı.', 'The cat trapped behind shutter 17 is safely home. The Ledger has it down as a dog.'] },
  { after: 'nufus', source: fm, title: ['Boş daireler dolu çıktı', 'Empty flats turn out to be full'], body: ['Bir dinleyicimiz aradı: “Komşum yokmuş. Ama dün bana çorba getirdi.”', 'A listener called: “My neighbour doesn’t exist, apparently. But she brought me soup yesterday.”'] },
  { after: 'muzayede', source: wall, title: ['Üç mahallede aynı iki harf', 'The same two letters in three districts'], body: ['“UY”', '“UY”'] },
  { after: 'alici', source: mizan, title: ['Veri pazarı çökertildi', 'Data market shut down'], body: ['Kaynağı belirsiz kayıtları satan pazar kapatıldı. Kaynağın belirsiz kalması için çalışmalar sürüyor.', 'The market selling records from an unknown source has been closed. Work continues to keep the source unknown.'] },
  { after: 'muhbir', when: ['ruhsat', 'esnaf'], source: fm, title: ['Kırk imza, tek dilekçe', 'Forty signatures, one appeal'], body: ['Çarşının dilekçesi mahkemeye ulaştı. Kırk kopyanın kırkında da aynı yazım hatası var. Kimin yazdığı bu yüzden bilinmiyor.', 'The market’s appeal has reached the court. All forty copies have the same spelling mistake, so nobody can tell who wrote it.'] },
  { after: 'muhbir', when: ['ruhsat', 'pazar'], source: city, title: ['Çarşıda dört dükkân satıldı', 'Four shops sold in the market'], body: ['Alıcı, fiyatları dükkân sahiplerinden önce biliyordu. Kendisini tebrik ederiz.', 'The buyer knew the prices before the owners did. Congratulations to the buyer.'] },
  { after: 'denizkayit', source: city, title: ['Liman yangını', 'Fire in the harbour'], body: ['19 Aralık gecesi çıkan yangında can kaybı yok. Soruşturma, yangından önce tamamlandı.', 'Nobody was hurt in the fire on the night of 19 December. The investigation was completed before the fire.'] },
  { after: 'rozet', source: mizan, title: ['Şüpheliler listesi uzuyor', 'List of suspects grows'], body: ['Güvenliğiniz için hazırlanan liste artık alfabetik değil, mahalleye göre sıralanıyor.', 'The list prepared for your safety is now sorted by district instead of by name.'] },
  { after: 'aramakine', when: ['muhbir', 'ses'], source: wall, title: ['Mizan’ın arka duvarında', 'On Mizan’s back wall'], body: ['“Tahminleri biz yazdık.” Altında başka bir el yazısı: “Biz de inandık.”', '“We were the ones guessing.” Below it, in another hand: “And we believed you.”'] },
  { after: 'aramakine', when: ['muhbir', 'sakla'], source: fm, title: ['Deniz kenarından bir istek', 'A request from the seaside'], body: ['Adını vermeyen bir dinleyici Son Vapur’u istedi. “Burada kahvaltıya süt koymuyorlar,” dedi, “çok rahatım.”', 'A listener who gave no name asked for Last Ferry. “They don’t put milk on the breakfast table here,” the caller said. “I’m very comfortable.”'] },
  { after: 'basin', source: fm, title: ['(Yayın kesildi)', '(Broadcast interrupted)'], body: ['“…taslak yangından iki gün önce yazılmış. Tekrar ediyorum, iki gün…”', '“…the draft was written two days before the fire. I repeat, two days…”'] },
  { after: 'emir', source: mizan, title: ['Söylentilere inanmayın', 'Do not believe the rumours'], body: ['Defter’de uydurma kayıt yoktur. Uydurma kayıt olduğunu söyleyenlerin kayıtları incelenmektedir.', 'There are no made-up records in the Ledger. The records of anyone saying so are being reviewed.'] },
  { after: 'hastane', source: city, title: ['Kısa kesintiler için özür', 'Apology for the short outages'], body: ['Kesintiler planlıdır, kısadır ve bir şey aramakla ilgisi yoktur.', 'The outages are planned, brief and have nothing to do with searching for anything.'] },
  { after: 'trafo', source: fm, title: ['Çarşı mumla bekledi', 'The market waited by candlelight'], body: ['Işıklar gittiğinde kimse bağırmadı. Biri saymaya başladı, herkes katıldı: sekize kadar.', 'When the lights went out nobody shouted. Someone started counting and everyone joined in, up to eight.'] },
  { after: 'ses', source: wall, title: ['Kulenin dibinde', 'At the foot of the tower'], body: ['“Hatırlıyorum.” Altında dört yüz imza.', '“I remember.” Four hundred signatures below it.'] },
  { after: 'bekcioda', source: mizan, title: ['Bekçi görevinden ayrıldı', 'The Keeper has left the post'], body: ['Mizan’ın hiç Bekçi diye bir çalışanı olmamıştır. Yerine yenisi aranmaktadır.', 'Mizan has never had an employee called the Keeper. A replacement is being sought.'] },
  { after: 'bekcioda', source: city, title: ['Yeni yılınız kutlu olsun', 'Happy New Year'], body: ['1 Ocak kayıtlarınız 28 Aralık’ta tamamlanmıştır. Evde kalmanıza gerek yoktur, evde kaldınız.', 'Your records for 1 January were completed on 28 December. There is no need to stay at home. You stayed at home.'] },
  { after: 'yikim', source: city, title: ['Yıkım ertelendi', 'Demolition postponed'], body: ['Eski ağ merkezinin yıkımı, binanın belediyeye ait olduğunun hatırlanması üzerine ertelendi.', 'The demolition of the old network centre has been postponed after it was remembered that the city owns it.'] },
  { after: 'raf', source: fm, title: ['812', '812'], body: ['Meral Gün bankaya eski puanının çıktısıyla gitti. Memur “böyle bir puan yok” dedi. Sırada bekleyen otuz kişi de cebinden birer kâğıt çıkardı.', 'Meral Gün went to the bank with a printout of her old score. The clerk said there was no such score. The thirty people behind her each took a piece of paper out of their pockets.'] },
  { after: 'kagit', source: fm, title: ['Köprüde dört ton kâğıt', 'Four tons of paper on the bridge'], body: ['Bir kamyon durduruldu, trafik üç saat aksadı. Kimse korna çalmadı. Herkes kendi adını aradı.', 'A truck was stopped and traffic stood still for three hours. Nobody honked. Everyone was looking for their own name.'] },
  { after: 'fatura6', source: mizan, title: ['Simit ısı yayar', 'Bagels give off heat'], body: ['Denetim raporuna göre eski merkez çevresindeki sıcaklığın nedeni simittir. Konu kapanmıştır.', 'According to the inspection report, the warmth around the old centre is caused by bagels. The matter is closed.'] },
  { after: 'omurga', when: ['kagit', 'tara'], source: city, title: ['Belgeler evine dönüyor', 'Papers find their way home'], body: ['Toplanan belgeler, belediyenin bilgisi dışında sahiplerine ulaşmaktadır. Belediye teşekkürleri kabul eder.', 'The collected documents are reaching their owners without the city’s knowledge. The city accepts your thanks.'] },
  { after: 'omurga', when: ['kagit', 'kirala'], source: wall, title: ['Eski merkezin kapısında', 'On the door of the old centre'], body: ['“Annemin imzası kaç ₵ eder?”', '“How many ₵ for my mother’s signature?”'] },
  { after: 'satis', source: mizan, title: ['Defter artık yedi şehirde', 'The Ledger, now in seven cities'], body: ['Komşu şehirler de geçmişlerini bize emanet etti. Geri almak için başvuru yapılamaz.', 'Neighbouring cities have entrusted their past to us. Applications to take it back are not accepted.'] },
  { after: 'ikikisi', source: wall, title: ['Akkıyı postanesinde', 'At the post office in Akkıyı'], body: ['“İkimiz de buradayız.” İmza: H. Duran', '“We are both here.” Signed: H. Duran'] },
  { after: 'ortakyayin', source: fm, title: ['Üç şehirden günaydın', 'Good morning from three cities'], body: ['Dün gece aynı şarkıyı dinledik. Sarnıç’tan bir dinleyici sonunu yanlış söyledi, artık doğrusu o.', 'Last night we all listened to the same song. A listener in Sarnıç got the ending wrong. That is now the right ending.'] },
  { after: 'esleme', when: ['satisekibi', 'uyar'], source: fm, title: ['Üç şehirde ışıklar yanıyor', 'Lights on in three cities'], body: ['Kesintinin yazıldığı gece geldi ve kimse uyumadı. Şalterlerin başında mahalleli bekledi. Hiçbir şey olmadı, en güzel haber buydu.', 'The night of the planned outage came and nobody slept. Neighbours stood guard at the switches. Nothing happened, and that was the best news of all.'] },
  { after: 'esleme', when: ['satisekibi', 'pazarlik'], source: mizan, title: ['Bakım çalışmaları iptal', 'Maintenance work cancelled'], body: ['Üç şehirde hiç planlanmamış olan çalışmalar iptal edilmiştir. Karşılığında bir ödeme yapılmamıştır. Makbuzunuzu saklayınız.', 'Work that was never planned in three cities has been cancelled. No payment was made in return. Please keep your receipt.'] },
  { after: 'saatler', source: city, title: ['Saatler hakkında', 'About the clocks'], body: ['Yelkenli’de bütün saatler dört dakika ileri gitti. Vapurlar bu yüzden ilk kez zamanında kalktı.', 'Every clock in Yelkenli jumped four minutes ahead. As a result the ferries left on time for the first time ever.'] },
  { after: 'kutuphane', source: fm, title: ['Kepenkler artık elle', 'Shutters by hand'], body: ['Hülya Er, çarşının kepenk sistemini söktürdü. Kırk kepenk her sabah elle açılıyor. Kedi hâlâ 17 numaranın önünde uyuyor.', 'Hülya Er had the market’s shutter system torn out. Forty shutters now go up by hand every morning. The cat still sleeps in front of number 17.'] },
  { after: 'yenibekci', source: mizan, title: ['Yeni Bekçi soru soruyor', 'The new Keeper is asking questions'], body: ['Bekçi yazılımının çalışanlara “neden” diye sorduğu doğrudur. Cevap vermeyiniz.', 'It is true that the Keeper software has been asking staff “why”. Please do not answer.'] },
  { after: 'sessizlik', source: fm, title: ['Dokuz saniye', 'Nine seconds'], body: ['Bir satır yazıldı ve silinmedi. Bir dakika oldu. Bir saat oldu. Hâlâ orada.', 'A line was written and not deleted. A minute went by. Then an hour. It is still there.'] },
  { after: 'anahtar', source: fm, title: ['Şehir uyumuyor', 'The city is awake'], body: ['Gece üçte bütün pencereler açık. Kimse nedenini bilmiyor, herkes bir şey bekliyor.', 'It is three in the morning and every window is lit. Nobody knows why. Everybody is waiting.'] },
  { after: 'tanik', source: fm, title: ['Arşivci serbest', 'Archivist released'], body: ['Elif Sönmez kapıda bekleyenlere teşekkür etti ve “sıradaki evrak kimin” diye sordu.', 'Elif Sönmez thanked the people waiting at the gate, then asked: “Whose paperwork is next?”'] },
  { after: 'sifir', when: ['sifir', 'sehir'], source: fm, title: ['Günaydın Körfez', 'Good morning, Bay'], body: ['Bu sabah haber okumuyoruz, herkes kendi haberini okuyor. Müziği açıyoruz. Bitirince bizi arayın.', 'We are not reading the news this morning. Everyone is reading their own. We will put some music on. Call us when you have finished.'] },
  { after: 'sifir', when: ['sifir', 'sehir'], source: city, title: ['İtiraz masası açıldı', 'Corrections desk now open'], body: ['Uydurma kayıtlar için sıra numarası 1.140.000’e kadar verilmiştir. Çay vardır.', 'Queue tickets for made-up records have been issued up to number 1,140,000. There is tea.'] },
  { after: 'sifir', when: ['sifir', 'deniz'], source: mizan, title: ['Nüfus bir kişi arttı', 'Population up by one'], body: ['Körfez’in nüfusu dün gece 03:12’de bir kişi artmıştır. Olağan dışı bir durum yoktur. Kimse saymamıştır.', 'The population of the Bay rose by one person at 03:12 last night. Nothing unusual took place. Nobody was counting.'] },
  { after: 'sifir', when: ['sifir', 'deniz'], source: fm, title: ['İki Kupa isteyen dinleyici', 'A request for Two Mugs'], body: ['Adını sorduk. Yavaşça söyledi, alışmaya çalışıyormuş: Deniz.', 'We asked for a name. The caller said it slowly, still getting used to it: Deniz.'] },
];

const at = (n: News) => missions.findIndex((m) => m.id === n.after);
/** Görev sırasıyla; aynı görevden sonra gelen proxy haberi en yenisi sayılır. */
export const news: readonly News[] = [...events, ...proxyNews].sort((a, b) => at(a) - at(b));
