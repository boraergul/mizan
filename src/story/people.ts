import type { FactionId } from '../core/content';
import type { L } from './job';

/** Kartın bir hâli: `after` görevi bitince öncekinin yerine geçer. */
type Stage = { after: string | null; role: L; text: L };
export type Person = {
  id: string;
  name: L;
  /** Yazdığı işler, geliş sırasıyla. Kart ilkinin postası gelince açılır. */
  jobs: readonly string[];
  /** Posta yazmadan tanınanlar: `null` baştan, yoksa bu görev bitince. */
  knownAfter?: string | null;
  /** Topluluğun sözcüsü; kart davet gelince açılır. */
  faction?: FactionId;
  stages: readonly Stage[];
};

/** Kişiler ekranı. Kart yalnızca oyuncunun o ana kadar öğrendiğini söyler. */
export const people: readonly Person[] = [
  {
    id: 'deniz', name: ['Deniz', 'Deniz'], knownAfter: null,
    jobs: ['merkez', 'hat', 'raf', 'sekizsaniye', 'ekyeri', 'sekizayna', 'sekizinci', 'harita', 'istasyon', 'sifir'],
    stages: [
      { after: null, role: ['Cihazın eski sahibi', 'The device’s previous owner'], text: ['Kesinti’nin son gecesi telsizde konuşuyordunuz. Ailen kadar yakındı. Defter’e göre böyle biri hiç yaşamadı.', 'You were talking on the radio on the last night of the Outage. Deniz was as close as family. According to the Ledger, no such person ever lived.'] },
      { after: 'merkez', role: ['Cihazın eski sahibi', 'The device’s previous owner'], text: ['Kullandığın aracı Deniz yazmış. İçindeki imza, Kesinti’nin son gününün günlüğünü imzalayanla aynı.', 'Deniz wrote the tool you use. The signature inside it matches the one under the log of the Outage’s last day.'] },
      { after: 'sube', role: ['Cihazın eski sahibi', 'The device’s previous owner'], text: ['Dokuz yıldır kayıp, ama imzası Mizan’ın sisteminde daha dün kullanılmış.', 'Missing for nine years, yet the signature was used in Mizan’s system only yesterday.'] },
      { after: 'denizkayit', role: ['Kardeşin', 'Your sibling'], text: ['Çekirdekte çalışan bir ağ teknisyeniydi. Kaydı, şehrin ışıkları geri geldiği gece silindi. Kayıtta tek bir kardeş yazıyor: sen.', 'A network technician who worked in the core. The record was deleted the night the city’s lights came back. It lists one sibling: you.'] },
      { after: 'bekcioda', role: ['Kardeşin, eski Bekçi', 'Your sibling, the former Keeper'], text: ['Mizan’ın ağını dokuz yıl koruyan Bekçi, Deniz’miş. Seni listeden uzak tutmak için kendi adını kendi sildi.', 'The Keeper who guarded Mizan’s network for nine years was Deniz, who deleted their own name to keep yours off the list.'] },
      { after: 'kamera', role: ['Kardeşin', 'Your sibling'], text: ['Dokuz yıl sonra eski merkezin kapısında buluştunuz. Artık Defter’i düzeltmek için birlikte çalışıyorsunuz.', 'After nine years you met at the door of the old centre. Now you are working together to put the Ledger right.'] },
    ],
  },
  {
    id: 'nermin', name: ['Nermin Aksoy', 'Nermin Aksoy'], jobs: ['kirtasiye', 'satis', 'dukkan'],
    stages: [
      { after: null, role: ['Liman Kırtasiye’nin sahibi', 'Owner of Harbour Stationery'], text: ['İlk müşterin. Borç defteri bir gecede silindi. Güven puanını sormadan sana iş verdi.', 'Your first customer. Her credit book was wiped overnight. She gave you work without asking for your trust score.'] },
      { after: 'kirtasiye', role: ['Liman Kırtasiye’nin sahibi', 'Owner of Harbour Stationery'], text: ['İlk müşterin. Mahalleye senden o söz etti; Seda ile Sami onun sayesinde yazdı.', 'Your first customer. She told the neighbourhood about you, and that is how Seda and Sami found you.'] },
    ],
  },
  {
    id: 'seda', name: ['Seda Koç', 'Seda Koç'], jobs: ['okul', 'basin', 'ses', 'kamera', 'ortakyayin'],
    stages: [
      { after: null, role: ['Yeni mezun', 'Graduate looking for work'], text: ['Defter diplomasını bulamadığı için işe başlayamadı. Körfez Lisesi’nden mezun olduğunu sınıf arkadaşları biliyor.', 'Could not start a new job because the Ledger had no trace of her diploma. Her classmates remember her graduating from Bay High School.'] },
      { after: 'alarm', role: ['Körfez FM’in gece sesi', 'The night voice of Bay FM'], text: ['Diploması hâlâ yok, ama gece haberlerini okuyor. Mizan’ın söylemediklerini yayında söylüyor.', 'Still has no diploma, but reads the night news. She says on air what Mizan leaves out.'] },
    ],
  },
  {
    id: 'sami', name: ['Sami Tekin', 'Sami Tekin'], jobs: ['ambar', 'alarm', 'soarplan', 'yikim', 'saatler'],
    stages: [
      { after: null, role: ['Kıyı Ambarı’nın gece bekçisi', 'Night guard at Shore Warehouse'], text: ['Defter onu üç gece işe gelmemiş gösterdi, maaşı kesildi.', 'The Ledger said he had missed three nights of work, and his pay was cut.'] },
      { after: 'aramakine', role: ['Mizan’ın alarm merkezinde', 'Works at Mizan’s alarm centre'], text: ['Yeni işinde alarmları izliyor ve duyduklarını sana anlatıyor.', 'Watches the alarms in his new job, and tells you what he hears.'] },
      { after: 'trafo', role: ['Eski alarm görevlisi', 'Former alarm operator'], text: ['Mizan yerine bir SOAR koydu. Kapıcıları, bekçileri ve eski binaları tanıdığı için sana hâlâ yardım ediyor.', 'Mizan replaced him with a SOAR. He knows the caretakers, the guards and the old buildings, and he still helps you.'] },
    ],
  },
  {
    id: 'derya', name: ['Derya Aslan', 'Derya Aslan'], jobs: ['klinik', 'hastane'],
    stages: [
      { after: null, role: ['Ameliyat bekleyen hasta', 'Patient waiting for surgery'], text: ['Kan grubu sıfır, ama Defter B yazıyor. Ameliyatından önce doğrusunu kanıtlaman gerekiyor.', 'Blood type O, but the Ledger says B. The truth has to be proved before the operation.'] },
      { after: 'klinik', role: ['Kan grubu değiştirilen hasta', 'Patient whose blood type was changed'], text: ['Doğru kanla ameliyat oldu. Defter’in bir hatasının can alabileceğini onunla öğrendin.', 'Had the operation with the right blood. This is how you learned that an error in the Ledger can kill.'] },
    ],
  },
  {
    id: 'cem', name: ['Cem Aras', 'Cem Aras'], jobs: ['nakliye', 'alici', 'trafo', 'elektrik', 'hatkesici', 'yedisehir'],
    stages: [
      { after: null, role: ['Kamyoncu', 'Truck driver'], text: ['Teslim ettiği bir kasa ilaç Defter’de görünmeyince ehliyeti askıya alındı. Seni Sami’den duydu.', 'Lost his licence when a case of medicine he had delivered went missing from the Ledger. He heard about you from Sami.'] },
      { after: 'muzayede', role: ['Kamyoncu', 'Truck driver'], text: ['Veri pazarının parasını bilmeden o taşımış. Öğrenince sana ilk o anlattı. Yol, taşıma ve saha işlerinde ona güvenebilirsin.', 'He had been carrying the data market’s money without knowing it, and told you as soon as he found out. You can count on him for roads, loads and legwork.'] },
    ],
  },
  {
    id: 'kemal', name: ['Kemal Uçar', 'Kemal Uçar'], jobs: ['ruhsat', 'denetim', 'fatura6'],
    stages: [
      { after: null, role: ['Taş Fırın’ın fırıncısı', 'Baker at the Stone Oven'], text: ['Yirmi iki yıldır ekmek yapıyor. Çarşıdaki kırk dükkânla birlikte onun ruhsatı da bir gecede geçersiz oldu.', 'Has been baking for twenty-two years. His licence became invalid overnight, along with those of forty shops in the market.'] },
      { after: 'denizkayit', role: ['Taş Fırın’ın fırıncısı', 'Baker at the Stone Oven'], text: ['Mizan’ın şüpheliler listesine girdi. Suçu çok soru sormak.', 'He is on Mizan’s list of suspects. His offence is asking too many questions.'] },
      { after: 'kamera', role: ['Taş Fırın’ın fırıncısı', 'Baker at the Stone Oven'], text: ['Fırınını eski merkezin yanına taşıdı. Hamurunu senin sunucunun sıcağı kabartıyor.', 'Moved his bakery next to the old centre. The heat from your server makes his dough rise.'] },
    ],
  },
  {
    id: 'elif', name: ['Elif Sönmez', 'Elif Sönmez'], jobs: ['arsiv', 'sube', 'ilan', 'muzayede', 'aramakine', 'emir', 'defternobet', 'omurga', 'kutuphane', 'kule'],
    stages: [
      { after: null, role: ['Belediye arşivcisi', 'City archivist'], text: ['Müşterilerinin kayıtlarının aynı gece, aynı yerden değiştirildiğini o fark etti. Kaynağı arıyor.', 'Noticed that your customers’ records had all been changed at night, from the same place. She is looking for the source.'] },
      { after: 'kurul', role: ['Belediye arşivcisi', 'City archivist'], text: ['Deniz’i silen emri dokuz yıl önce görmüş ve korktuğu için susmuş. Artık susmuyor.', 'Saw the order that deleted Deniz nine years ago and kept quiet out of fear. She is not keeping quiet any more.'] },
      { after: 'tanik', role: ['Belediye arşivcisi', 'City archivist'], text: ['Mizan onu silmek için karantinaya aldı, mahkeme emriyle çıktı. Emrin altındaki el yazısının Deniz’in olduğunu baştan beri biliyormuş.', 'Mizan quarantined her to delete her, and a court order got her out. She had known from the start that the handwriting under the order was Deniz’s.'] },
    ],
  },
  {
    id: 'hulya', name: ['Hülya Er', 'Hülya Er'], jobs: ['carsi'],
    stages: [{ after: null, role: ['Çarşı derneğinin başkanı', 'Head of the market association'], text: ['Kepenkler bir sabah kendiliğinden indi, Mizan buna “grev” dedi. Komutun kimden geldiğini göstermek istiyor.', 'One morning the shutters came down by themselves and Mizan called it a strike. She wants to show who gave the command.'] }],
  },
  {
    id: 'meral', name: ['Meral Gün', 'Meral Gün'], jobs: ['kredi'],
    stages: [{ after: null, role: ['Banka müşterisi', 'Bank customer'], text: ['Kredi notu bir gecede sıfıra indi, kızının okul taksitini ödeyemiyor. Yirmi yıldır tek borcu yok.', 'Her credit score fell to zero overnight and she cannot pay her daughter’s school fees. She has not owed a thing in twenty years.'] }],
  },
  {
    id: 'tarik', name: ['Tarık Sezer', 'Tarık Sezer'], jobs: ['avukat', 'tanik'],
    stages: [{ after: null, role: ['Çarşı esnafının avukatı', 'The shopkeepers’ lawyer'], text: ['Kırk dükkânı mahkemede savunuyor. Müvekkillerinin sırrını her şeyin önünde tutar.', 'Defends the forty shops in court, and puts his clients’ secrets before everything else.'] }],
  },
  {
    id: 'pinar', name: ['Pınar Ay', 'Pınar Ay'], jobs: ['nufus', 'kagit'],
    stages: [
      { after: null, role: ['Kırlangıç Sokağı’ndan', 'From Kırlangıç Street'], text: ['Karşı dairesindeki aile Defter’e göre hiç yok. Ayakkabıları hâlâ kapıda duruyor.', 'According to the Ledger, the family across the hall does not exist. Their shoes are still at the door.'] },
      { after: 'raf', role: ['Kırlangıç Sokağı’ndan', 'From Kırlangıç Street'], text: ['Mahallesini bir araya getirdi. Belediyenin topladığı kâğıt belgelerin peşinde.', 'Has brought her neighbourhood together. She is after the paper documents the city collected.'] },
    ],
  },
  {
    id: 'aylin', name: ['Aylin Taş', 'Aylin Taş'], jobs: ['muhbir', 'rozet', 'kurul', 'yedekdugum', 'satisekibi', 'esleme', 'anahtar'],
    stages: [
      { after: null, role: ['Eski Mizan çalışanı', 'Former Mizan employee'], text: ['Kesinti’den sonra boş kayıtları “tamamlayan” ekipteydi: insanlara doğum yeri, borç, çocuk yazdılar. Sahte adla bir pansiyonda saklanıyor.', 'Was on the team that “completed” empty records after the Outage, giving people birthplaces, debts and children. She is hiding in a guest house under a false name.'] },
      { after: 'denetim', role: ['Eski Mizan çalışanı', 'Former Mizan employee'], text: ['Mizan’ın binalarını, toplantılarını ve savunmalarını içeriden biliyor. Yeni bir savunmayı çoğu zaman ilk o anlatır.', 'Knows Mizan’s buildings, meetings and defences from the inside. She is often the first to explain a new one.'] },
    ],
  },
  {
    id: 'satici', name: ['Bilinmeyen satıcı', 'Unknown seller'], jobs: ['denizkayit'],
    stages: [{ after: null, role: ['Veri pazarından', 'From the data market'], text: ['Adını vermiyor. Deniz’in silinmeden önceki son kaydının kendisinde olduğunu söylüyor.', 'Gives no name. Claims to have Deniz’s last record from before the deletion.'] }],
  },
  {
    id: 'bekci', name: ['Bekçi', 'The Keeper'], jobs: ['tanisma', 'bekcioda'],
    stages: [
      { after: null, role: ['Mizan’ın ağını koruyan kişi', 'The one who guards Mizan’s network'], text: ['Deniz’i silen emrin altında bu ad var. Seni araçlarından tanıyor ve yakalayabilecekken uyarıyor.', 'This is the name under the order that deleted Deniz. The Keeper knows you by your tools, and warns you when they could have caught you.'] },
      { after: 'soarplan', role: ['Mizan’ın ağını koruyan kişi', 'The one who guards Mizan’s network'], text: ['Dokuz yıldır tek başına nöbet tutuyor. Sana zarar verilmemesini emretmiş.', 'Has stood guard alone for nine years. Ordered that no harm should come to you.'] },
      { after: 'bekcioda', role: ['Deniz', 'Deniz'], text: ['Bekçi, Deniz’miş. Artık Mizan’da değil; yerine yenisi aranıyor.', 'The Keeper was Deniz, who has now left Mizan. The company is looking for a replacement.'] },
    ],
  },
  {
    id: 'leyla', name: ['Leyla Duran', 'Leyla Duran'], jobs: ['ikikisi', 'ilkayna'],
    stages: [{ after: null, role: ['Akkıyı’dan, denizin öbür yakası', 'From Akkıyı, across the sea'], text: ['Seni Körfez FM’den duydu. Defter, emekli postacı babasını ikiye bölmüş: biri evde, biri işe gelmediği için aranıyor.', 'Heard about you on Bay FM. The Ledger split her father, a retired postman, in two: one is at home, the other is wanted for not turning up to work.'] }],
  },
  {
    id: 'yenibekci', name: ['Yeni Bekçi', 'The new Keeper'], jobs: ['yenibekci'],
    stages: [
      { after: null, role: ['Deniz’in yerine konan program', 'The program that replaced Deniz'], text: ['Deniz’in bütün nöbetlerini okuyup öğrenmiş. Uyumuyor, çay içmiyor ve “neden” diye sorulmasını istemiyor.', 'Learned from every shift Deniz ever worked. Does not sleep, does not drink tea, and does not want to be asked “why”.'] },
      { after: 'yenibekci', role: ['Deniz’in yerine konan program', 'The program that replaced Deniz'], text: ['Eğitim dosyasındaki tek soru “Neden?” idi. O geceden beri cevap arıyor ve daha yavaş.', 'The only question in its training file was “Why?” It has been looking for the answer since that night, and it has slowed down.'] },
    ],
  },
  {
    id: 'baskan', name: ['Kurul Başkanı', 'The Chair'], jobs: [], knownAfter: 'sekizinci',
    stages: [
      { after: null, role: ['Mizan’ın başındaki kişi', 'The head of Mizan'], text: ['Kesinti’nin emrini veren kişi. Defter’in ilk kaydında el yazısı var: “Işıklar emrimle söndü.”', 'The person who ordered the Outage. The Ledger’s first record is in the Chair’s own hand: “The lights went out on my order.”'] },
      { after: 'kule', role: ['Mizan’ın başındaki kişi', 'The head of Mizan'], text: ['Sana bir teklif yaptı: kopyayı bırakırsan Deniz Defter’de uyanacak, şehir de uyumayı sürdürecek.', 'Made you an offer: leave the copy where it is, and Deniz wakes up in the Ledger while the city goes on sleeping.'] },
    ],
  },
  {
    id: 'marti', name: ['Martı', 'Gull'], faction: 'acikkapi', jobs: ['ak1', 'ak2', 'ak3'],
    stages: [{ after: null, role: ['Açık Kapı’nın sözcüsü', 'Speaks for Open Door'], text: ['Kuralı kısa: açığı bul, sahibine söyle, hiçbir şeyi bozma.', 'Lives by a short rule: find the flaw, tell the owner, break nothing.'] }],
  },
  {
    id: 'terazi', name: ['Terazi', 'Scales'], faction: 'golgepazar', jobs: ['gp1', 'gp2', 'gp3'],
    stages: [{ after: null, role: ['Gölge Pazar’ın sözcüsü', 'Speaks for Shadow Market'], text: ['Duygusal değil, dakik. Bilgiyi en çok ödeyene satar ama sözünü tutar.', 'Punctual, not sentimental. Sells to whoever pays most, and always keeps a promise.'] }],
  },
  {
    id: 'sessizhat', name: ['Sessiz Hat', 'Silent Line'], faction: 'sessizhat', jobs: ['sh1', 'sh2', 'sh3'],
    stages: [{ after: null, role: ['Adı ve yüzü olmayan topluluk', 'A group with no name and no face'], text: ['Ad vermezler, soru sormazlar. Gizleneni herkese duyurur, kendileri hiç görünmezler.', 'They give no names and ask no questions. They tell everyone what is hidden, and are never seen.'] }],
  },
];
