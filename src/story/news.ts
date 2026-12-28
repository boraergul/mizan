import type { L } from './job';

/** Körfez'de olanlar; `after` görevi bitince görünür. Bazıları oyuncuyla hiç ilgili değildir. */
export type News = { after: string | null; source: L; title: L; body: L };

const mizan: L = ['Mizan Haber', 'Mizan News'];
const fm: L = ['Körfez FM', 'Bay FM'];
const wall: L = ['Duvar yazısı', 'Graffiti'];
const city: L = ['Belediye', 'City notice'];

export const news: readonly News[] = [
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
  { after: 'denizkayit', source: city, title: ['Liman yangını', 'Fire in the harbour'], body: ['19 Aralık gecesi çıkan yangında can kaybı yok. Soruşturma, yangından önce tamamlandı.', 'Nobody was hurt in the fire on the night of 19 December. The investigation was completed before the fire.'] },
  { after: 'rozet', source: mizan, title: ['Şüpheliler listesi uzuyor', 'List of suspects grows'], body: ['Güvenliğiniz için hazırlanan liste artık alfabetik değil, mahalleye göre sıralanıyor.', 'The list prepared for your safety is now sorted by district instead of by name.'] },
  { after: 'basin', source: fm, title: ['(Yayın kesildi)', '(Broadcast interrupted)'], body: ['“…taslak yangından iki gün önce yazılmış. Tekrar ediyorum, iki gün…”', '“…the draft was written two days before the fire. I repeat, two days…”'] },
  { after: 'emir', source: mizan, title: ['Söylentilere inanmayın', 'Do not believe the rumours'], body: ['Defter’de uydurma kayıt yoktur. Uydurma kayıt olduğunu söyleyenlerin kayıtları incelenmektedir.', 'There are no made-up records in the Ledger. The records of anyone saying so are being reviewed.'] },
  { after: 'hastane', source: city, title: ['Kısa kesintiler için özür', 'Apology for the short outages'], body: ['Kesintiler planlıdır, kısadır ve bir şey aramakla ilgisi yoktur.', 'The outages are planned, brief and have nothing to do with searching for anything.'] },
  { after: 'trafo', source: fm, title: ['Çarşı mumla bekledi', 'The market waited by candlelight'], body: ['Işıklar gittiğinde kimse bağırmadı. Biri saymaya başladı, herkes katıldı: sekize kadar.', 'When the lights went out nobody shouted. Someone started counting and everyone joined in, up to eight.'] },
  { after: 'ses', source: wall, title: ['Kulenin dibinde', 'At the foot of the tower'], body: ['“Hatırlıyorum.” Altında dört yüz imza.', '“I remember.” Four hundred signatures below it.'] },
  { after: 'bekcioda', source: mizan, title: ['Bekçi görevinden ayrıldı', 'The Keeper has left the post'], body: ['Mizan’ın hiç Bekçi diye bir çalışanı olmamıştır. Yerine yenisi aranmaktadır.', 'Mizan has never had an employee called the Keeper. A replacement is being sought.'] },
  { after: 'anahtar', source: fm, title: ['Şehir uyumuyor', 'The city is awake'], body: ['Gece üçte bütün pencereler açık. Kimse nedenini bilmiyor, herkes bir şey bekliyor.', 'It is three in the morning and every window is lit. Nobody knows why. Everybody is waiting.'] },
  { after: 'tanik', source: fm, title: ['Arşivci serbest', 'Archivist released'], body: ['Elif Sönmez kapıda bekleyenlere teşekkür etti ve “sıradaki evrak kimin” diye sordu.', 'Elif Sönmez thanked the people waiting at the gate, then asked: “Whose paperwork is next?”'] },
];
