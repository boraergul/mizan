import { job } from './job';

/** 4. bölüm, Kurumsal Ağ: silme emri Bekçi kod adlı birinden gelmiş. */
export const chapter4 = [
  job({
    id: 'denetim', chapter: 4, host: 'denetim-ofisi', address: '192.0.2.33', at: [78, 18], layers: [3, 3, 3, 3], edr: 6, alarm: 28,
    from: ['Kemal Uçar', 'Kemal Uçar'],
    subject: ['Beni de hacker yaptılar', 'Now I’m a hacker too'],
    body: [
      'Mizan “olanların sorumlusu hackerlar” dedi. Liste açıkladılar, ben de varım. Ben daha geçen ay fırının kartlı kasasını öğrendim.\n\nDenetim ofisi her şüpheli için bir gerekçe yazıyor. Benimkini bul. Listede kaçıncı sıradaysam gerekçe dosyam da o numaradaymış.',
      'Mizan says “hackers are responsible for everything”. They published a list, and I’m on it. I only learned to use the bakery’s card reader last month.\n\nThe audit office writes a justification for each suspect. Find mine. They say the file number is my position on the list.',
    ],
    done: ['Gerekçe tek satır: “Çok soru soruyor.” Kemal Usta çerçeveletti.', 'The justification is one line: “Asks too many questions.” Kemal had it framed.'],
    wrong: ['İndi ama bu Kemal Uçar’ın gerekçesi değil. Listedeki sırasını say.', 'Downloaded, but this is not Kemal Uçar’s file. Count his position on the list.'],
    files: [
      ['supheliler.txt', 0.1, ['Seda Koç\nTarık Sezer\nHülya Er\nKemal Uçar\nSami Tekin', 'Seda Koç\nTarık Sezer\nHülya Er\nKemal Uçar\nSami Tekin']],
      ['gerekce-1.pdf', 80, ['Diplomasında ısrar ediyor.', 'Insists on having a diploma.']],
      ['gerekce-2.pdf', 80, ['Duruşmaya geldi.', 'Turned up to the hearing.']],
      ['gerekce-3.pdf', 80, ['Kapısına kayıt astı.', 'Pinned a log to the door.']],
      ['gerekce-4.pdf', 80, ['Çok soru soruyor.', 'Asks too many questions.']],
      ['gerekce-5.pdf', 80, ['Geceleri uyanık.', 'Awake at night.']],
    ],
    goal: 'gerekce-4.pdf', clue: 'supheliler.txt',
  }),
  job({
    id: 'rozet', chapter: 4, host: 'mizan-insan-kaynaklari', address: '203.0.113.72', at: [74, 14], layers: [3, 3, 3, 3, 3], edr: 5, alarm: 28,
    from: ['Aylin Taş', 'Aylin Taş'],
    subject: ['Tanımadığı cihazı almaz', 'It won’t let in a device it doesn’t know'],
    body: [
      'Kurumsal ağa girmek için kapıdan değil, cihazdan geçmen gerekir. NAC yalnızca tanıdığı bilgisayarları alır. Taklitçi, tanıdığı bir cihazın kimliğini kopyalar.\n\nİçeride geçici rozet listeleri var. 4. kata çıkabilen rozetlerin listesini getir. Emirler o kattan çıkar.',
      'To get into the corporate network you don’t need a door, you need a device. NAC only lets in computers it knows. Mimic copies the identity of one it trusts.\n\nInside there are lists of temporary badges. Bring me the list of badges that can reach the 4th floor. That is where the orders come from.',
    ],
    done: ['4. kata çıkabilen üç rozet var. İkisi insan, üçüncüsünün adı yok.', 'Three badges reach the 4th floor. Two are people. The third has no name.'],
    wrong: ['İndi ama bu rozetler 4. kata çıkmıyor. Renklerin anlamına bak.', 'Downloaded, but these badges don’t reach the 4th floor. Check what the colours mean.'],
    files: [
      ['renkler.txt', 0.1, ['yeşil   giriş katı\nmavi    1. ve 2. kat\ngri     3. kat\nbeyaz   bütün katlar', 'green   ground floor\nblue    floors 1 and 2\ngrey    floor 3\nwhite   every floor']],
      ['rozet-yesil.csv', 120, ['212 kişi', '212 people']],
      ['rozet-mavi.csv', 120, ['64 kişi', '64 people']],
      ['rozet-gri.csv', 120, ['9 kişi', '9 people']],
      ['rozet-beyaz.csv', 120, ['Yönetici\nTemizlik\n(adsız)  giriş: her gece 03:00', 'Director\nCleaning\n(no name)  enters: every night 03:00']],
    ],
    goal: 'rozet-beyaz.csv', clue: 'renkler.txt',
  }),
  job({
    id: 'aramakine', chapter: 4, host: 'mizan-destek', address: '198.51.100.162', at: [86, 24], layers: [4, 3, 4, 4, 3], edr: 5, alarm: 30,
    pivot: {
      at: 2, hosts: ['ic-destek', 'ic-yazici', 'ic-kat4'], target: 'ic-yazici', clue: 'ag-notu.txt',
      files: [
        ['ag-notu.txt', 0.1, ['ic-destek   dışarıya kapalı, yeniden kuruluyor\nic-yazici   bütün katlara çıktı gönderir, 4. kat dahil\nic-kat4     doğrudan bağlanan kaydedilir', 'ic-destek   closed, being reinstalled\nic-yazici   sends printouts to every floor, including the 4th\nic-kat4     anyone connecting directly is recorded']],
        ['talep-318.txt', 0.1, ['4. kat yazıcısı yine “siluet” diye bir kullanıcıdan iş almış. Öyle bir kullanıcımız yok.', 'The 4th floor printer took a job from a user called “silhouette” again. We have no such user.']],
      ],
    },
    from: ['Elif Sönmez', 'Elif Sönmez'],
    subject: ['Bir makineden diğerine', 'From one machine to the next'],
    body: [
      '4. kata dışarıdan ulaşılmıyor. Ama destek masasının makinesi hem dışarıyı hem içeriyi görüyor. Önce ona gir, dosyalarını oku, sonra içerideki doğru makineye atla. Yanlış makineye atlarsan iz bırakırsın.\n\nSon çıktı kuyruğunu getir. O katta ne yazdırıldıysa orada görünür. Kısa kuyruklarla vakit kaybetme, en uzununu istiyorum.',
      'You can’t reach the 4th floor from outside. But the support desk machine sees both sides. Get into that first, read its files, then jump to the right machine inside. Jumping to the wrong one leaves trace.\n\nBring me the last print queue. Whatever they print on that floor shows up there. Don’t bother with the short ones, I want the longest.',
    ],
    done: ['Kuyrukta 61 sayfa var. Başlığı: “Tamamlanan kayıtlar, haftalık”.', 'There are 61 pages in the queue, titled “Completed records, weekly”.'],
    wrong: ['İndi ama en uzun kuyruk bu değil. Sayaç dosyasındaki sayfa sayılarına bak.', 'Downloaded, but it is not the longest queue. Check the page counts in the counter file.'],
    files: [
      ['sayac.txt', 0.1, ['kuyruk-a   4 sayfa\nkuyruk-b   17 sayfa\nkuyruk-c   61 sayfa\nkuyruk-d   9 sayfa', 'kuyruk-a   4 pages\nkuyruk-b   17 pages\nkuyruk-c   61 pages\nkuyruk-d   9 pages']],
      ['kuyruk-a.prn', 200, ['yemek listesi', 'lunch menu']],
      ['kuyruk-b.prn', 200, ['yangın talimatı', 'fire instructions']],
      ['kuyruk-c.prn', 200, ['Tamamlanan kayıtlar, haftalık. 1.204 kişi.', 'Completed records, weekly. 1,204 people.']],
      ['kuyruk-d.prn', 200, ['izin formları', 'leave forms']],
    ],
    goal: 'kuyruk-c.prn', clue: 'sayac.txt',
    choice: {
      q: ['Elinde bu hafta geçmişi değiştirilen 1.204 kişinin listesi var.', 'You hold a list of 1,204 people whose past was changed this week.'],
      options: [
        { id: 'duvar', faction: 'sessizhat', text: ['Listeyi şehrin ekranlarına yansıt', 'Put the list on the city’s screens'], after: ['On bir dakika ekranda kaldı. On bir dakika yetti.', 'It stayed up for eleven minutes. Eleven minutes was enough.'] },
        { id: 'aracilar', faction: 'golgepazar', text: ['Kayıtlarını geri isteyenlere tek tek sat', 'Sell each entry back to its owner'], after: ['Kuyruk uzundu. Bazıları teşekkür etti, bazıları tükürdü.', 'There was a long queue. Some said thank you. Some spat.'] },
      ],
    },
  }),
  job({
    id: 'alarm', chapter: 4, host: 'mizan-alarm-merkezi', address: '192.0.2.90', at: [90, 36], layers: [4, 4, 4, 3, 4], edr: 5, alarm: 30, siem: 12,
    from: ['Sami Tekin', 'Sami Tekin'],
    subject: ['Alarm odasında gece bekçisiyim', 'I’m the night guard in the alarm room'],
    body: [
      'Yeni işim Mizan’ın alarm merkezinde. Biliyorum, biliyorum. Ama maaşımı ödüyorlar.\n\nBurada bir SIEM var, bütün alarmları birbirine bağlıyor. İki kapıyı arka arkaya açarsan “aynı kişi” der. Araya on iki saniye koyarsan ya da Geciktirici kullanırsan görmez.\n\nGeçen cuma gecesi dördüncü kattan bir alarm geldi, sonra kaydı kayboldu. Yedeği duruyor. Onu al.',
      'My new job is in Mizan’s alarm centre. I know, I know. But they pay me.\n\nThey have a SIEM here that connects all the alarms. If you open two doors in a row it says “same person”. Leave twelve seconds between them, or use Delayer, and it won’t notice.\n\nLast Friday night an alarm came from the 4th floor, and then its record disappeared. The backup is still here. Take it.',
    ],
    done: ['Alarmın nedeni: “Bekçi kapıyı içeriden açtı.”', 'The cause of the alarm: “The Keeper opened the door from inside.”'],
    wrong: ['İndi ama 4. katın cuma alarmı burada değil. Alarm kodlarını çöz.', 'Downloaded, but the 4th floor’s Friday alarm is not here. Work out the alarm codes.'],
    files: [
      ['kodlar.txt', 0.1, ['Kod: gün + kat\nP pazartesi, S salı, C cuma, T cumartesi\nÖrnek: P2 = pazartesi, 2. kat', 'Code: day + floor\nP Monday, S Tuesday, C Friday, T Saturday\nExample: P2 = Monday, 2nd floor']],
      ['alarm-c2.log', 280, ['Cuma, 2. kat: açık pencere', 'Friday, 2nd floor: open window']],
      ['alarm-c4.log', 280, ['Cuma, 4. kat, 03:00: kapı içeriden açıldı\nkimlik: Bekçi', 'Friday, 4th floor, 03:00: door opened from inside\nidentity: Keeper']],
      ['alarm-p4.log', 280, ['Pazartesi, 4. kat: temizlik', 'Monday, 4th floor: cleaning']],
      ['alarm-t4.log', 280, ['Cumartesi, 4. kat: test', 'Saturday, 4th floor: test']],
    ],
    goal: 'alarm-c4.log', clue: 'kodlar.txt',
  }),
  job({
    id: 'basin', chapter: 4, host: 'mizan-basin', address: '203.0.113.180', at: [70, 26], layers: [4, 4, 4, 4, 4], gates: [1, 1, 2, 1, 1], window: 20, edr: 5, alarm: 30, siem: 12, waf: 'base64',
    from: ['Seda Koç, Körfez FM', 'Seda Koç, Bay FM'],
    subject: ['Haberi olaydan önce yazmışlar', 'They wrote the news before it happened'],
    body: [
      'Diplomam hâlâ yok ama bir işim var: Körfez FM’de gece haberlerini okuyorum. Mizan’ın basın bülteni her olaydan sonra hemen geliyor. Fazla hemen.\n\nLiman yangını 19 Aralık’ta çıktı. Bültenin taslağı ne zaman yazılmış? Yangından önce hazırlanan taslağı bul, yayında okuyayım.',
      'I still have no diploma, but I have a job: I read the night news on Bay FM. Mizan’s press release always arrives right after anything happens. A bit too fast.\n\nThe harbour fire was on 19 December. When was the release drafted? Find the draft that was written before the fire and I’ll read it on air.',
    ],
    done: ['Seda taslağı yayında okudu. Yayın dört dakika sonra kesildi.', 'Seda read the draft on air. The broadcast was cut four minutes later.'],
    wrong: ['İndi ama yangın taslağının ilk hâli bu değil. Tarihleri ve konuları eşleştir.', 'Downloaded, but this is not the early draft about the fire. Match the topics and dates.'],
    files: [
      ['plan.txt', 0.1, ['taslak-1  yıldönümü töreni   yazıldı 2 Ara\ntaslak-2  liman yangını      yazıldı 17 Ara\ntaslak-3  liman yangını      yazıldı 19 Ara, düzeltme\ntaslak-4  kesinti özrü       yazıldı 21 Ara', 'taslak-1  anniversary       written 2 Dec\ntaslak-2  harbour fire      written 17 Dec\ntaslak-3  harbour fire      written 19 Dec, corrected\ntaslak-4  outage apology    written 21 Dec']],
      ['taslak-1.doc', 420, ['“Defter dokuz yaşında!”', '“The Ledger turns nine!”']],
      ['taslak-2.doc', 420, ['“Bu geceki yangının sorumlusu hackerlardır.” (17 Aralık)', '“Hackers are responsible for tonight’s fire.” (17 December)']],
      ['taslak-3.doc', 420, ['“Bu geceki yangının sorumlusu hackerlardır.” (19 Aralık)', '“Hackers are responsible for tonight’s fire.” (19 December)']],
      ['taslak-4.doc', 420, ['“Kısa kesintiler için özür dileriz.” Henüz kesinti olmadı.', '“We apologise for the short outages.” There have been no outages yet.']],
    ],
    goal: 'taslak-2.doc', clue: 'plan.txt',
  }),
  job({
    id: 'kurul', chapter: 4, host: 'mizan-yonetim', address: '198.51.100.211', at: [76, 12], layers: [4, 4, 4, 4, 4], gates: [1, 2, 1, 1, 1], window: 20, edr: 5, alarm: 28, siem: 12, trap: 'baskan-gunlugu.docx',
    pivot: {
      at: 3, hosts: ['ic-toplanti', 'ic-mutfak', 'ic-kasa'], target: 'ic-toplanti', clue: 'sekreter.txt',
      files: [
        ['sekreter.txt', 0.1, ['Tutanaklar toplantı odasının makinesinde durur.\nMutfaktaki yalnızca çay siparişi alır.\nKasa makinesi dün söküldü, yerine alarm kondu.', 'The minutes are on the meeting room machine.\nThe one in the kitchen only takes tea orders.\nThe safe’s machine was removed yesterday and replaced with an alarm.']],
      ],
    },
    from: ['Aylin Taş', 'Aylin Taş'],
    subject: ['Kurul bunu oyladı', 'The board voted on it'],
    body: [
      'Boş kayıtları tahminle doldurma kararı bir toplantıda alındı. Oradaydım, kapıda bekliyordum. İçeriden alkış geldi.\n\nKurul makinesi doğrudan görünmez, önce sekreterin makinesine gir. Tahmin kararının tutanağını getir. Kaçıncı toplantı olduğunu bilmiyorum, ama o gün dışarısı hâlâ karanlıktı.',
      'The decision to fill empty records with guesses was made at a meeting. I was there, waiting at the door. I heard applause from inside.\n\nYou can’t see the board’s machine directly, so go through the secretary’s machine first. Bring me the minutes of the guessing decision. I don’t know which meeting it was, but it was still dark outside that day.',
    ],
    done: ['Karar oybirliğiyle alınmış. Bir çekimser: “Bekçi adayı”.', 'The vote was unanimous, with one abstention: “the Keeper candidate”.'],
    wrong: ['İndi ama tahmin kararı bu toplantıda alınmamış. Gündem listesine bak.', 'Downloaded, but the guessing decision was not made at this meeting. Check the agenda.'],
    files: [
      ['gundem.txt', 0.1, ['kurul-01  Kesinti 3. gün     durum\nkurul-02  Kesinti 10. gün    eksik kayıtlar için yöntem\nkurul-03  Kesinti’den 1 hafta sonra  basın\nkurul-04  Kesinti’den 1 yıl sonra    kutlama', 'kurul-01  Outage day 3        status\nkurul-02  Outage day 10       method for missing records\nkurul-03  1 week after        press\nkurul-04  1 year after        celebration']],
      ['not.txt', 0.1, ['Başkanın günlüğü diye bir şey yoktur. Başkan yazmaz.', 'There is no such thing as the chair’s diary. The chair does not write.']],
      ['kurul-01.pdf', 440, ['Durum kötü.', 'It is bad.']],
      ['kurul-02.pdf', 440, ['Karar: eksik kayıtlar en olası değerle doldurulacak. Halka söylenmeyecek.\nçekimser: 1', 'Decision: missing records will be filled with the most likely value. The public will not be told.\nabstained: 1']],
      ['kurul-03.pdf', 440, ['Slogan seçildi: “Defter sizi hatırlar.”', 'Slogan chosen: “The Ledger remembers you.”']],
      ['kurul-04.pdf', 440, ['Pasta sipariş edildi.', 'A cake was ordered.']],
    ],
    goal: 'kurul-02.pdf', clue: 'gundem.txt',
    choice: {
      q: ['Tutanak, Defter’in uydurma olduğunun yazılı kanıtı. Ne yaparsın?', 'The minutes are written proof that the Ledger was made up. What do you do?'],
      options: [
        { id: 'mahkeme', faction: 'acikkapi', text: ['Tarık Sezer’e ver, mahkemeye sunsun', 'Give it to Tarık Sezer for the court'], after: ['Mahkeme belgeyi kabul etti. Sonra mahkemenin kaydı değişti.', 'The court accepted the document. Then the court’s record changed.'] },
        { id: 'radyo', faction: 'sessizhat', text: ['Seda’ya ver, korsan yayında okusun', 'Give it to Seda for a pirate broadcast'], after: ['Yayını kaç kişi dinledi bilinmiyor. Ertesi gün herkes birbirine bakıyordu.', 'Nobody knows how many listened. The next day everyone was looking at each other.'] },
      ],
    },
  }),
  job({
    id: 'emir', chapter: 4, host: 'mizan-kat-4', address: '203.0.113.4', at: [82, 10], layers: [4, 4, 4, 4, 4], edr: 5, alarm: 26, siem: 12, waf: 'parcali', trap: 'deniz.txt',
    from: ['Elif Sönmez', 'Elif Sönmez'],
    subject: ['Silme emrini buldum', 'I found the deletion order'],
    body: [
      'Hazır mısın? 4. katın emir defteri açık. Deniz’in kaydını silen emir orada. Kesinti’nin son gecesi verilmiş ve tek bir kişi için.\n\nSana daha önce söylemedim: bu belgeyi ben dokuz yıl önce gördüm. Altında bir isim vardı ve korktum.\n\nArtık korkmaktan yoruldum. Emri getir.',
      'Are you ready? The 4th floor’s order book is open. The order that deleted Deniz is in it. It was given on the last night of the Outage, for one person only.\n\nI never told you this: I saw that document nine years ago. There was a name at the bottom, and I was scared.\n\nI’m tired of being scared. Bring the order.',
    ],
    done: ['Emrin altında tek bir ad var: Bekçi.', 'There is a single name at the bottom of the order: the Keeper.'],
    wrong: ['İndi ama Deniz’in silme emri bu değil. Son gece verilen ve tek kişilik emri ara.', 'Downloaded, but this is not the order for Deniz. Look for the one from the last night, for one person.'],
    files: [
      ['emir-defteri.txt', 0.1, ['emir   gece     kişi\n0031   10.      11\n0032   11.      1\n0033   11.      212\n0034   sonrası  203', 'order  night    people\n0031   10th     11\n0032   11th     1\n0033   11th     212\n0034   after    203']],
      ['emir-0031.pdf', 440, ['11 kişi, imza: kurul', '11 people, signed: the board']],
      ['emir-0032.pdf', 440, ['1 kişi: Deniz\nişlem: tam silme, kardeşinin kaydına dokunulmayacak\nimza: Bekçi', '1 person: Deniz\naction: full deletion, the sibling’s record is not to be touched\nsigned: the Keeper']],
      ['emir-0033.pdf', 440, ['212 kişi: tamamlama\nimza: kurul', '212 people: completion\nsigned: the board']],
      ['emir-0034.pdf', 440, ['203 kişi, imza: kurul', '203 people, signed: the board']],
    ],
    goal: 'emir-0032.pdf', clue: 'emir-defteri.txt', video: 'emir',
  }),
];
