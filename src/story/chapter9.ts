import { job } from './job';

/** 9. bölüm, Sıfır Noktası: bozulmamış tek kopya ve son karar. */
export const chapter9 = [
  job({
    id: 'harita', chapter: 9, host: 'eski-tramvay', address: '192.0.2.5', at: [58, 60], layers: [8, 8, 8, 8, 8], failover: 25, edr: 5, alarm: 28, siem: 12, waf: 'hex',
    from: ['Deniz', 'Deniz'],
    subject: ['Bir kopya var', 'There is one copy'],
    body: [
      'Aynalar sustu, artık yazılan kalıyor. Bu adresten yazmayalı dokuz yıl oldu.\n\nKesinti’den önceki son gerçek kopyayı ben sakladım. Kayıtların bozulmamış hâli. Mizan bunu biliyor, kısa kesintilerle onu arıyor. Bulursa yok eder.\n\nYerini bir haritaya işaretledim ve haritayı tramvay idaresinin arşivine gizledim. Artık çalışmayan hattın haritası. Kimse ona bakmaz.',
      'The mirrors are quiet. I haven’t used this address in nine years.\n\nI hid the last real copy from before the Outage: the records, undamaged. Mizan knows, and is using the short outages to search for it. If they find it they will destroy it.\n\nI marked the place on a map and hid the map in the tram office archive. It is the map of the line that no longer runs. Nobody looks at that one.',
    ],
    done: ['Haritada tek bir işaret var: Fener Adası, eski telsiz istasyonu.', 'There is one mark on the map: Lantern Island, the old radio station.'],
    wrong: ['İndi ama bu hat hâlâ çalışıyor. Kapanan hattı bul.', 'Downloaded, but this line still runs. Find the one that closed.'],
    files: [
      ['tarife.txt', 0.1, ['Hat 1  her 10 dk\nHat 2  her 15 dk\nHat 3  Kesinti’den beri kapalı\nHat 4  yalnızca hafta sonu', 'Line 1  every 10 min\nLine 2  every 15 min\nLine 3  closed since the Outage\nLine 4  weekends only']],
      ['hat-1.svg', 80000, ['Kule, Çarşı, Rıhtım', 'Tower, Market, Quay']],
      ['hat-2.svg', 80000, ['Hal, Tersane', 'Wholesale market, Shipyard']],
      ['hat-3.svg', 80000, ['Rıhtım, Fener Adası (kalemle bir daire çizilmiş)', 'Quay, Lantern Island (circled in pen)']],
      ['hat-4.svg', 80000, ['Sahil', 'Shore']],
    ],
    goal: 'hat-3.svg', clue: 'tarife.txt',
  }),
  job({
    id: 'istasyon', chapter: 9, host: 'fener-istasyonu', address: '198.51.100.3', at: [52, 58], layers: [8, 7, 8, 8, 8], gates: [1, 4, 1, 1, 1], window: 16, edr: 5, alarm: 26, soar: 44, waf: 'base64',
    from: ['Deniz', 'Deniz'],
    subject: ['Kasa üç anahtarla açılır', 'The vault opens with three keys'],
    body: [
      'Kopya istasyonun kasasında. Tek başına bir işe yaramaz, şifreli. Üç anahtara böldüm: biri burada, biri benim eski işimde, biri de senin en iyi bildiğin yerde.\n\nİlk anahtar istasyonun frekans defterinde. Seninle konuştuğumuz frekansı ara. Kesinti’den bir gün önce doğum günündü, frekansı ona göre seçmiştim: ayın on dokuzu.',
      'The copy is in the station’s vault. It is useless on its own because it is encrypted. I split the key in three: one is here, one is at my old job, and one is in the place you know best.\n\nThe first key is in the station’s frequency book. Look for the frequency we used to talk on. Your birthday was the day before the Outage, and I picked the frequency to match: the nineteenth.',
    ],
    done: ['Birinci anahtar sende. Kenarına küçük bir pasta çizilmiş.', 'You have the first key. Someone drew a small cake next to it.'],
    wrong: ['İndi ama o frekans bu değil. Ayın on dokuzu ne demek olabilir?', 'Downloaded, but this is not the frequency. What could “the nineteenth” mean?'],
    files: [
      ['frekanslar.txt', 0.1, ['kanal A  118,0  liman\nkanal B  119,0  özel, kayıt dışı\nkanal C  121,5  acil\nkanal D  124,0  hava', 'channel A  118.0  harbour\nchannel B  119.0  private, off the books\nchannel C  121.5  emergency\nchannel D  124.0  weather']],
      ['kanal-a.key', 80000, ['liman trafiği', 'harbour traffic']],
      ['kanal-b.key', 80000, ['ANAHTAR 1/3', 'KEY 1/3']],
      ['kanal-c.key', 80000, ['acil çağrılar', 'emergency calls']],
      ['kanal-d.key', 80000, ['hava durumu', 'weather reports']],
    ],
    goal: 'kanal-b.key', clue: 'frekanslar.txt',
  }),
  job({
    id: 'anahtar', chapter: 9, host: 'mizan-egitim', address: '203.0.113.88', at: [88, 20], layers: [9, 8, 7, 8, 9], gates: [1, 1, 4, 1, 1], window: 16, cut: 28, edr: 5, alarm: 26, siem: 12, trap: 'anahtar-2.key',
    from: ['Aylin Taş', 'Aylin Taş'],
    subject: ['Deniz’i ben eğitmiştim', 'I trained Deniz'],
    body: [
      'Deniz bu kez kendi adıyla yazdı. Oturup ağladım.\n\nİkinci anahtar, Bekçi adaylarına verdiğim eğitimin sınav kâğıtlarında. Deniz yanlış cevabı bilerek yazmıştı, beni güldürmek için. Bütün kâğıtlar doğruyken yalnızca birinde bir hata var. Anahtar o kâğıtta.\n\nAdı “anahtar” olan dosyaya dokunma. O kadar da kolay değil.',
      'This time Deniz signed with a real name. I sat down and cried.\n\nThe second key is in the exam papers from the course I taught to Keeper candidates. Deniz wrote one wrong answer on purpose, to make me laugh. Every paper is perfect except one. The key is in that paper.\n\nDon’t touch the file called “key”. It is not that easy.',
    ],
    done: ['İkinci anahtar sende. Yanlış cevap: “Güvenliğin en zayıf halkası çaydır.”', 'You have the second key. The wrong answer: “The weakest link in security is tea.”'],
    wrong: ['İndi ama bu kâğıtta hata yok. Not listesine bak.', 'Downloaded, but this paper has no mistakes. Check the grades.'],
    files: [
      ['notlar.txt', 0.1, ['aday 1: 100\naday 2: 100\naday 3: 95\naday 4: 100', 'candidate 1: 100\ncandidate 2: 100\ncandidate 3: 95\ncandidate 4: 100']],
      ['sinav-1.pdf', 84000, ['Hepsi doğru.', 'All correct.']],
      ['sinav-2.pdf', 84000, ['Hepsi doğru.', 'All correct.']],
      ['sinav-3.pdf', 84000, ['Soru 20: “Güvenliğin en zayıf halkası çaydır.”\nANAHTAR 2/3', 'Question 20: “The weakest link in security is tea.”\nKEY 2/3']],
      ['sinav-4.pdf', 84000, ['Hepsi doğru.', 'All correct.']],
    ],
    goal: 'sinav-3.pdf', clue: 'notlar.txt',
    choice: {
      q: ['İki anahtar sende. Üye olduğun ya da tanıdığın bir topluluktan yardım isteyebilirsin.', 'You hold two keys. You can ask one of the communities for help.'],
      options: [
        { id: 'acik', faction: 'acikkapi', text: ['Açık Kapı’dan kopyayı doğrulamasını iste', 'Ask Open Door to verify the copy'], after: ['Yüz gönüllü, kopya açılınca kontrol etmek için sıraya girdi.', 'A hundred volunteers lined up to check the copy once it opens.'] },
        { id: 'sessiz', faction: 'sessizhat', text: ['Sessiz Hat’tan yayın için hazır olmasını iste', 'Ask Silent Line to be ready to broadcast'], after: ['Şehrin çatılarında küçük antenler belirdi.', 'Small antennas appeared on the city’s rooftops.'] },
      ],
    },
  }),
  job({
    id: 'dukkan', chapter: 9, host: 'liman-kirtasiye-2', address: '203.0.113.25', at: [78, 62], layers: [9, 9, 9, 9, 8], failover: 25, edr: 5, alarm: 26, siem: 12, soar: 46, waf: 'parcali',
    from: ['Nermin Aksoy, Liman Kırtasiye', 'Nermin Aksoy, Harbour Stationery'],
    subject: ['Başladığın yer', 'Where you started'],
    body: [
      'Dükkânıma bir zarf bırakılmış, üstünde senin kod adın var. İçinde “en iyi bildiği yer” yazıyor. İlk işin benim bilgisayarımdı ya, kastettiği o olmalı.\n\nMizan dün makineme el koydu ve üstüne dünyanın kilidini vurdu. Yedeklerim hâlâ içinde. İlk gün hangisini aldıysan yine onu al.',
      'Someone left an envelope at my shop with your code name on it. It says “the place they know best”. My computer was your first job, so that must be it.\n\nMizan seized my machine yesterday and put every lock in the world on it. My backups are still inside. Take the same one you took on the first day.',
    ],
    done: ['Üçüncü anahtar sende. İlk gün gözünden kaçan son satırın altındaymış: “D., bir kalem.”', 'You have the third key. It was under the last row, the one you missed on day one: “D., one pen.”'],
    wrong: ['İndi ama ilk gün aldığın yedek bu değildi. Borçların silinmesinden önceki geceyi hatırla.', 'Downloaded, but this is not the one you took on day one. Remember the night before the debts were wiped.'],
    files: [
      ['notlar.txt', 0.1, ['O kadar iş yaptın, benim yedeğimin hangi gün olduğunu unuttun mu?\nBorçlar 14 Kasım sabahı sıfırdı.', 'All those jobs, and you have forgotten which day my backup was from?\nThe debts were zero on the morning of 14 November.']],
      ['yedek-12-kasim.csv', 88000, ['toplam borç: 18.420', 'total owed: 18,420']],
      ['yedek-13-kasim.csv', 88000, ['toplam borç: 18.965\nson satır: D., bir kalem\nANAHTAR 3/3', 'total owed: 18,965\nlast row: D., one pen\nKEY 3/3']],
      ['yedek-14-kasim.csv', 88000, ['toplam borç: 0', 'total owed: 0']],
    ],
    goal: 'yedek-13-kasim.csv', clue: 'notlar.txt',
  }),
  job({
    id: 'tanik', chapter: 9, host: 'mizan-karantina', address: '192.0.2.61', at: [90, 28], layers: [9, 9, 9, 7, 9], gates: [1, 1, 1, 4, 1], window: 16, edr: 5, alarm: 26, siem: 12, soar: 46, trap: 'elif-kaydi.pdf',
    pivot: {
      at: 2, hosts: ['ic-koridor', 'ic-hucre', 'ic-revir'], target: 'ic-hucre', clue: 'nobetci.txt',
      files: [
        ['nobetci.txt', 0.1, ['Getirilenlerin kaydı değişene kadar tutulduğu makine: hücre.\nKoridor kameraları kaydeder. Revir boş.', 'The machine that holds people until their records are changed: the cell.\nThe corridor cameras record. The infirmary is empty.']],
      ],
    },
    from: ['Tarık Sezer, avukat', 'Tarık Sezer, lawyer'],
    subject: ['Elif’i aldılar', 'They took Elif'],
    body: [
      'Elif Sönmez dün akşam arşivden çıkmadı. Mizan “böyle bir çalışanımız olmadı” diyor. Kaydı bu gece 03:12’de silinecek.\n\nKarantina ağında silinmeyi bekleyenlerin tutma emirleri var. Elif’in emrini getirirsen mahkeme onu sabaha kadar korur. Adını yazmazlar, yalnızca mesleğini yazarlar. Adının açıkça yazdığı dosya tuzaktır.',
      'Elif Sönmez never left the archive last night. Mizan says “we never had such an employee”. Her record will be deleted tonight at 03:12.\n\nThe quarantine network holds the orders for people waiting to be deleted. Bring me Elif’s and the court can protect her until morning. They never write the name, only the job. A file that spells out her name is a trap.',
    ],
    done: ['Elif saat 02:50’de kapıdan çıktı. İlk sözü: “Bitirelim şunu.”', 'Elif walked out at 02:50. Her first words: “Let’s finish this.”'],
    wrong: ['İndi ama bu Elif’in tutma emri değil. Elif’in mesleği neydi?', 'Downloaded, but this is not Elif’s order. What was her job?'],
    files: [
      ['bekleyenler.txt', 0.1, ['tutma-1  gazeteci\ntutma-2  fırıncı\ntutma-3  arşivci\ntutma-4  doktor', 'tutma-1  journalist\ntutma-2  baker\ntutma-3  archivist\ntutma-4  doctor']],
      ['tutma-1.pdf', 88000, ['Seda K. bulunamadı.', 'Seda K. not found.']],
      ['tutma-2.pdf', 88000, ['Kemal U. serbest.', 'Kemal U. released.']],
      ['tutma-3.pdf', 88000, ['E.S., silme saati 03:12', 'E.S., deletion at 03:12']],
      ['tutma-4.pdf', 88000, ['Dr. Akın, serbest.', 'Dr. Akın, released.']],
    ],
    goal: 'tutma-3.pdf', clue: 'bekleyenler.txt',
  }),
  job({
    id: 'kule', chapter: 9, host: 'mizan-kulesi', address: '198.51.100.1', at: [78, 30], layers: [9, 9, 9, 9, 9], cut: 28, failover: 25, edr: 5, alarm: 25, siem: 12, soar: 46, waf: 'hex',
    from: ['Elif Sönmez', 'Elif Sönmez'],
    subject: ['Kulenin planı', 'The plan of the tower'],
    body: [
      'Sana bir itiraf borçluyum. Dokuz yıl önce silme emrini gördüğümde altındaki el yazısını tanıdım. Deniz’indi. Söylesem seni de silerlerdi. Sustum, sonra da söyleyemedim.\n\nKopya yalnızca kulenin çekirdeğinden yazılabilir. Oraya giden bakım yolu ayda bir gece açılıyor. Ocak ayınınki bu gece. Bir sonrakine kadar kopyayı taşırlar. Takvimi çöz, bu gecenin kartını al.\n\nHepimiz buradayız. Nermin Hanım çay getirdi.',
      'I owe you a confession. Nine years ago I saw the deletion order and knew the handwriting. It was Deniz’s. If I’d told you, they’d have deleted you too. I kept quiet, then it was too late.\n\nThe copy can only be written from the tower’s core. The maintenance route opens one night a month. January’s is tonight. By the next, they’ll have moved the copy. Read the calendar, take tonight’s pass.\n\nWe are all here.',
    ],
    done: ['Geçiş kartı sende. Son bağlantı kaldı.', 'You have the pass. One connection left.'],
    wrong: ['İndi ama bu geçiş kartı bu gece çalışmaz. Bakım takvimini oku.', 'Downloaded, but this pass does not work tonight. Read the maintenance calendar.'],
    files: [
      ['takvim.txt', 0.1, ['Bakım, her ayın son perşembesi.\nKasım: 26   Aralık: 31   Ocak: 28\nKart adı: gecis-AAGG', 'Maintenance is on the last Thursday of each month.\nNovember: 26   December: 31   January: 28\nPass name: gecis-MMDD']],
      ['baskan-notu.txt', 0.1, ['Genelde yazmam.\n\nBiz boşlukları doldurduk ve bu şehir dokuz yıl uyudu. Kopyayı yerinde bırakın. Yarın sabah kardeşiniz Defter’de uyanır, şehir de uyumaya devam eder. Karşılığında yalnızca susmanızı istiyorum. Bunu herkes yapıyor.\n\nKurul Başkanı', 'I do not usually write.\n\nWe filled in the gaps, and this city has slept for nine years. Leave the copy where it is. Tomorrow morning Deniz wakes up in the Ledger and the city goes on sleeping. All I ask in return is your silence. Everyone else manages it.\n\nChair of the Board']],
      ['gecis-1126.crt', 90000, ['süresi doldu', 'expired']],
      ['gecis-1231.crt', 90000, ['süresi doldu', 'expired']],
      ['gecis-0121.crt', 90000, ['geçersiz: ayın son perşembesi değil', 'not valid: not the last Thursday']],
      ['gecis-0128.crt', 90000, ['geçerli, bu gece 03:00-03:12', 'valid, tonight 03:00-03:12']],
    ],
    goal: 'gecis-0128.crt', clue: 'takvim.txt', video: 'teklif',
  }),
  job({
    id: 'sifir', chapter: 9, host: 'sifir-noktasi', address: '203.0.113.1', at: [76, 30], layers: [9, 9, 9, 9, 7], gates: [1, 1, 1, 1, 6], window: 14, failover: 25, edr: 5, alarm: 25, siem: 12, soar: 48, waf: 'parcali', trap: 'defter-ana-kopya.db',
    pivot: {
      at: 3, hosts: ['ic-defter', 'ic-vitrin', 'ic-cekirdek'], target: 'ic-cekirdek', clue: 'deniz.txt',
      files: [
        ['deniz.txt', 0.1, ['Buradan sonrasını birlikte yürüyoruz.\nDefter’in kendisine atlama, seni yazar.\nVitrin boş, törenler için.\nO gece indiğim yere in.', 'We walk the rest together.\nDon’t jump to the Ledger itself, it will write you in.\nThe showcase is empty, it is for ceremonies.\nGo down to where I went that night.']],
      ],
    },
    from: ['Deniz', 'Deniz'],
    subject: ['Bu kez sen çekirdeğe iniyorsun', 'This time you go down to the core'],
    body: [
      'Ben doğu hattındayım. Yeni Bekçi sana on iki dakika kapı açtı. “Neden” sorusunun cevabını bulmuş, bana söylemiyor.\n\nAynalar sustu, küçük satırlar kalıyor. Ama insan elle yazılmaz: Defter doğum mührü ister, mühürler de yalnızca kopyada. Kopya bir kez yazılır. Onunla ya bütün uydurmaları gösterirsin ya da tek bir kişiyi geri getirirsin. Beni.\n\nBana sorma. Ben kararımı dokuz yıl önce verdim.\n\nKopyayı bul. Gerçek olan, en küçük olandır.',
      'I’m on the east line. The new Keeper has opened the door for twelve minutes. It found the answer to “why” and won’t tell me.\n\nSmall lines stay written now, but a person can’t be added by hand. The Ledger wants a birth seal, and only the copy has them. It can be written once: expose everything they made up, or bring back one person. Me.\n\nDon’t ask me. I chose nine years ago.\n\nThe real copy is the smallest.',
    ],
    done: ['Kopya sende. Saat 03:12. Şehir bekliyor.', 'You have the copy. It is 03:12. The city is waiting.'],
    wrong: ['İndi ama gerçek kopya bu değil. Gerçekten kurtarılan kayıtlar ne kadardı?', 'Downloaded, but this is not the real copy. How many records were really recovered?'],
    files: [
      ['ozet.txt', 0.1, ['kopya-a  1.900.000 kayıt, eksiksiz\nkopya-b  1.900.000 kayıt, eksiksiz\nkopya-c    760.000 kayıt, yüzde altmışı boş', 'kopya-a  1,900,000 records, complete\nkopya-b  1,900,000 records, complete\nkopya-c    760,000 records, sixty per cent empty']],
      ['kopya-a.db', 95000, ['Her satır dolu. Fazla dolu.', 'Every row is full. Too full.']],
      ['kopya-b.db', 95000, ['Her satır dolu. Fazla dolu.', 'Every row is full. Too full.']],
      ['kopya-c.db', 90000, ['Boşluklar boş bırakılmış. Gerçek böyle görünüyor.\nSenin satırın dolu. Sen uydurma değilsin.', 'The gaps were left as gaps. This is what the truth looks like.\nYour row is filled in. You were never made up.']],
    ],
    goal: 'kopya-c.db', clue: 'ozet.txt',
    choice: {
      q: ['Kopya yalnızca bir kez yazılabilir. Neyi geri getiriyorsun?', 'The copy can be written only once. What do you bring back?'],
      options: [
        { id: 'sehir', text: ['Şehrin gerçeğini: Defter’in uydurma olduğunu herkese kanıtla', 'The city’s truth: prove to everyone that the Ledger was made up'], after: ['Deniz: “Doğru olan buydu. Adım olmadan da kardeşinim.”', 'Deniz: “That was the right thing. I’m still your sibling without a name.”'] },
        { id: 'deniz', text: ['Deniz’in adını: kardeşinin kaydını geri yaz', 'Deniz’s name: write your sibling’s record back'], after: ['Deniz: “Bunu yapmamalıydın. Teşekkür ederim.”', 'Deniz: “You shouldn’t have done that. Thank you.”'] },
      ],
    },
  }),
];
