import { job } from './job';

/** 5. bölüm, Karşı Taraf: Bekçi oyuncunun uygulamalarını tanıyor. */
export const chapter5 = [
  job({
    id: 'hastane', chapter: 5, host: 'korfez-hastanesi', address: '192.0.2.12', at: [72, 38], layers: [4, 4, 4, 4, 4], edr: 5, alarm: 28, siem: 12,
    from: ['Derya Aslan', 'Derya Aslan'],
    subject: ['Işıklar sekiz saniye gitti', 'The lights went out for eight seconds'],
    body: [
      'Ameliyatım iyi geçti, sağ ol. Ama dün gece hastanede ışıklar sekiz saniye gitti. Jeneratör devreye girmeden önce herkes nefesini tuttu. Yaşlılar “yine mi” dedi.\n\nHastanenin elektrik kaydında kesintinin nereden geldiği yazar. Hangi hat olduğunu bul ve o hattın kaydını getir.',
      'My surgery went well, thank you. But last night the hospital lost power for eight seconds. Everyone held their breath until the generator started. The old people said “not again”.\n\nThe hospital’s power log shows where the cut came from. Find out which line it was and bring me the log for that line.',
    ],
    done: ['Kesinti dışarıdan değil, Mizan’ın çekirdeğinden gelmiş. Birisi bir şeyi deniyor.', 'The cut did not come from outside. It came from Mizan’s core. Someone is testing something.'],
    wrong: ['İndi ama sekiz saniyelik kesinti bu hatta olmamış. Teknisyenin notuna bak.', 'Downloaded, but the eight-second cut was not on this line. Check the technician’s note.'],
    files: [
      ['teknisyen.txt', 0.1, ['Kesinti 02:14’te, 8 saniye.\nO saatte ameliyathane ve yoğun bakım etkilendi, acil etkilenmedi.\nAcil kuzey hattında. Ameliyathane batı ve çekirdek hatlarında, yoğun bakım yalnızca çekirdekte.', 'The cut was at 02:14, for 8 seconds.\nThe operating rooms and intensive care were hit. Emergency was not.\nEmergency is on the north line. The operating rooms are on west and core, intensive care only on core.']],
      ['hat-kuzey.log', 1800, ['02:14  normal', '02:14  normal']],
      ['hat-bati.log', 1800, ['02:14  normal', '02:14  normal']],
      ['hat-cekirdek.log', 1800, ['02:14:03  gerilim 0\n02:14:11  gerilim normal\nkaynak: mizan, planlı', '02:14:03  voltage 0\n02:14:11  voltage normal\nsource: mizan, planned']],
      ['hat-yedek.log', 1800, ['02:14  devreye girmedi', '02:14  did not start']],
    ],
    goal: 'hat-cekirdek.log', clue: 'teknisyen.txt',
  }),
  job({
    id: 'tanisma', chapter: 5, host: 'mizan-nobetci', address: '203.0.113.33', at: [80, 16], layers: [4, 4, 4, 4, 4], edr: 4, alarm: 28, siem: 12, bekci: true,
    from: ['Bekçi', 'The Keeper'],
    subject: ['Seni tanıyorum', 'I know you'],
    body: [
      'Kırtasiye. Ambar. Arşiv. 4. kat. Hep aynı araçlarla geldin, artık onları uzaktan tanıyorum.\n\nBundan sonra son işinde kullandığın her uygulama bana daha çok ses çıkaracak. Beni durdurmak istiyorsan imzanı değiştirmen gerekir. Bunu neden söylediğimi sorma.\n\nNöbet çizelgem bu makinede. Gelip alabilir misin bakalım.',
      'The stationery shop. The warehouse. The archive. The 4th floor. You always come with the same tools, and now I can tell them from far away.\n\nFrom now on, every app you used in your last job will sound louder to me. If you want to stop me, you will have to change your signature. Don’t ask why I’m telling you this.\n\nMy shift schedule is on this machine. Let’s see if you can take it.',
    ],
    done: ['Çizelgede yalnızca bir kişi var. Dokuz yıldır izin kullanmamış.', 'There is only one person on the schedule. No days off in nine years.'],
    wrong: ['İndi ama bu Bekçi’nin çizelgesi değil. Geceleri 03:00’te gelen kim?', 'Downloaded, but this is not the Keeper’s schedule. Who arrives at 03:00 every night?'],
    files: [
      ['girisler.txt', 0.1, ['kart W-01  09:00\nkart W-02  18:30\nkart W-03  03:00, her gece', 'card W-01  09:00\ncard W-02  18:30\ncard W-03  03:00, every night']],
      ['cizelge-w01.xls', 1800, ['Yönetici. Golf günleri işaretli.', 'Director. Golf days marked.']],
      ['cizelge-w02.xls', 1800, ['Temizlik.', 'Cleaning.']],
      ['cizelge-w03.xls', 1800, ['Bekçi. 365 gece. Not: “Kahve değil, çay. İki kupa.”', 'The Keeper. 365 nights. Note: “Tea, not coffee. Two mugs.”']],
    ],
    goal: 'cizelge-w03.xls', clue: 'girisler.txt',
  }),
  job({
    id: 'trafo', chapter: 5, host: 'dogu-hatti', address: '198.51.100.55', at: [92, 50], layers: [5, 4, 5, 4, 5], gates: [1, 1, 2, 1, 1], window: 20, edr: 4, alarm: 28, bekci: true, waf: 'hex',
    from: ['Cem Aras', 'Cem Aras'],
    subject: ['Mahalle sırayla kararıyor', 'The districts go dark in turn'],
    body: [
      'Gece direksiyondayım, görüyorum: önce Tersane, ertesi gece Hal, sonra Sahil. Hepsi sekizer saniye. Rastgele değil bu, sıra var.\n\nDoğu hattının planında sıradaki mahalle yazıyordur. Listeyi çöz, bu gece kararacak yerin planını getir. İnsanları uyarayım.',
      'I drive at night, so I see it: first the Shipyard, the next night the Wholesale Market, then the Shore. Eight seconds each. It is not random. There is an order.\n\nThe east line’s plan must say which district is next. Work out the list and bring me the plan for tonight’s blackout, so I can warn people.',
    ],
    done: ['Çarşı o gece mumla bekledi. Sekiz saniye sürdü, kimse korkmadı.', 'The market waited with candles that night. It lasted eight seconds and nobody was afraid.'],
    wrong: ['İndi ama bu gecenin planı değil. Kararan yerlerin sırasını izle.', 'Downloaded, but this is not tonight’s plan. Follow the order of the districts.'],
    files: [
      ['sira.txt', 0.1, ['Deneme sırası: 2, 3, 1, 4\n1 Sahil   2 Tersane   3 Hal   4 Çarşı', 'Test order: 2, 3, 1, 4\n1 Shore   2 Shipyard   3 Wholesale market   4 Market Street']],
      ['plan-1.pdf', 1920, ['Sahil, 8 sn, yapıldı', 'Shore, 8 s, done']],
      ['plan-2.pdf', 1920, ['Tersane, 8 sn, yapıldı', 'Shipyard, 8 s, done']],
      ['plan-3.pdf', 1920, ['Hal, 8 sn, yapıldı', 'Wholesale market, 8 s, done']],
      ['plan-4.pdf', 1920, ['Çarşı, 8 sn, bu gece\namaç: eski kopyanın yerini bulmak', 'Market Street, 8 s, tonight\npurpose: to locate the old copy']],
    ],
    goal: 'plan-4.pdf', clue: 'sira.txt',
  }),
  job({
    id: 'soarplan', chapter: 5, host: 'mizan-mudahale', address: '192.0.2.166', at: [86, 14], layers: [5, 5, 5, 5, 4], edr: 4, alarm: 34, siem: 12, soar: 36, bekci: true,
    from: ['Sami Tekin', 'Sami Tekin'],
    subject: ['Artık insan beklemiyor', 'It doesn’t wait for a person any more'],
    body: [
      'Alarm odasındaki işime son verdiler. Yerime SOAR koydular: iz belli bir yere gelince kimseye sormadan bağlantını kesiyor. On beş saniyen oluyor. Oyalayıcı varsa kırk beş.\n\nHer saldırı türü için bir plan yazmışlar. “Tanıdık” diye bir plan da var, onu bana göstermediler. Onu getir.',
      'They let me go from the alarm room and replaced me with a SOAR. When your trace reaches a certain point it cuts your connection without asking anyone. You get fifteen seconds. Forty-five if you run Staller.\n\nThey wrote a plan for each type of attacker. There is one called “familiar” that they never showed me. Bring that one.',
    ],
    done: ['Plan tek cümle: “Bu kişiye zarar verilmeyecek.” İmza: Bekçi.', 'The plan is one sentence: “This person is not to be harmed.” Signed: the Keeper.'],
    wrong: ['İndi ama “tanıdık” planı bu değil. Plan numaralarını dizinden bul.', 'Downloaded, but this is not the “familiar” plan. Find its number in the index.'],
    files: [
      ['dizin.txt', 0.1, ['P-10  yabancı\nP-20  çalışan\nP-30  gazeteci\nP-40  tanıdık', 'P-10  stranger\nP-20  employee\nP-30  journalist\nP-40  familiar']],
      ['p-10.yml', 1920, ['takip et, yakala, bildir', 'track, catch, report']],
      ['p-20.yml', 1920, ['kartını kapat', 'disable their card']],
      ['p-30.yml', 1920, ['kaydını değiştir', 'change their record']],
      ['p-40.yml', 1920, ['Bu kişiye zarar verilmeyecek.\nBağlantısı kesilsin, evi aranmasın.\nimza: Bekçi', 'This person is not to be harmed.\nCut the connection, do not search the home.\nsigned: the Keeper']],
    ],
    goal: 'p-40.yml', clue: 'dizin.txt',
    choice: {
      q: ['SOAR planlarının hepsi elinde. Şehirde bunlardan zarar gören çok kişi var.', 'You have every SOAR plan. Many people in the city have been hurt by them.'],
      options: [
        { id: 'yama', faction: 'acikkapi', text: ['Planlara karşı ücretsiz bir koruma yayınla', 'Release free protection against the plans'], after: ['Koruma bir gecede üç bin kez kuruldu.', 'The protection was installed three thousand times in one night.'] },
        { id: 'kiralik', faction: 'golgepazar', text: ['Korumayı kiraya ver', 'Rent the protection out'], after: ['Aylık abone sayın dolmuşların toplamından fazla.', 'You now have more monthly subscribers than the bus company.'] },
      ],
    },
  }),
  job({
    id: 'hat', chapter: 5, host: 'yedek-hat', address: '203.0.113.222', at: [66, 40], layers: [5, 5, 5, 5, 5], gates: [1, 2, 1, 1, 1], window: 20, edr: 4, alarm: 28, siem: 12, bekci: true, trap: 'cekirdek-parolasi.txt',
    pivot: {
      at: 3, hosts: ['ic-dogu', 'ic-bati', 'ic-cekirdek'], target: 'ic-dogu', clue: 'eski-harita.txt',
      files: [
        ['eski-harita.txt', 0.1, ['Kesinti gecesi iki teknisyen iki uçtaydı.\nÇekirdektekinin hattı o gece silindi.\nÖteki hâlâ kendi hattını hatırlar: sen neredeydin?', 'On the night of the Outage two technicians stood at two ends.\nThe core technician’s line was deleted that night.\nThe other still remembers their own: where were you?']],
      ],
    },
    from: ['Cihazdan, zamanlanmış not', 'From the device, scheduled note'],
    subject: ['Telsizin öbür ucu', 'The other end of the radio'],
    body: [
      'Bunu okuyorsan epey yol geldin.\n\nO gece konuştuğumuz hat hâlâ duruyor. Mizan üstüne yeni ağını kurdu ama eskisini sökmedi. Hattın iki ucu vardı, sen kendi ucunu bilirsin.\n\nOrada konuşmalarımızın listesi olmalı. Son konuşmamızı bul. Ben ne dediğimi unutmadım. Sen de unutma.\n\nD.',
      'If you are reading this, you have come a long way.\n\nThe line we spoke on that night is still there. Mizan built its new network on top, but never removed the old one. The line had two ends. You know which one was yours.\n\nThere should be a list of our calls. Find the last one. I have not forgotten what I said. Don’t you forget either.\n\nD.',
    ],
    done: ['Son konuşma 03:12’de bitmiş. Sessizlikten önceki son kelime senin adın.', 'The last call ended at 03:12. The last word before the silence is your name.'],
    wrong: ['İndi ama son konuşma bu değil. Saatlere bak.', 'Downloaded, but this is not the last call. Look at the times.'],
    files: [
      ['cagri-listesi.txt', 0.1, ['Kesinti, 11. gece\ncagri-a  22:40\ncagri-b  03:09\ncagri-c  01:55\ncagri-d  00:20\n\ncekirdek-parolasi.txt sonradan konmuş, bizden değil.', 'Outage, night 11\ncagri-a  22:40\ncagri-b  03:09\ncagri-c  01:55\ncagri-d  00:20\n\ncekirdek-parolasi.txt was added later. It is not ours.']],
      ['cagri-a.wav', 1920, ['“Çay koydum. İki kupa.”', '“I made tea. Two mugs.”']],
      ['cagri-b.wav', 1920, ['“Bir şey buldum. Kimseye söyleme. Eğer dönmezsem beni arama, seni de silerler…”', '“I found something. Don’t tell anyone. If I don’t come back, don’t look for me, they will delete you too…”']],
      ['cagri-c.wav', 1920, ['“Yedekler boş. Hepsi.”', '“The backups are empty. All of them.”']],
      ['cagri-d.wav', 1920, ['“Sen doğu hattına bak. Ben çekirdeğe iniyorum.”', '“You take the east line. I’m going down to the core.”']],
    ],
    goal: 'cagri-b.wav', clue: 'cagri-listesi.txt',
  }),
  job({
    id: 'ses', chapter: 5, host: 'mizan-ses-arsivi', address: '198.51.100.99', at: [84, 30], layers: [5, 5, 5, 5, 5], edr: 4, alarm: 28, soar: 40, bekci: true, waf: 'parcali',
    from: ['Seda Koç, Körfez FM', 'Seda Koç, Bay FM'],
    subject: ['Bekçi’nin sesi var', 'The Keeper has a voice'],
    body: [
      'Yayınımı kestiklerinde hatta biri nefes alıyordu. Kaydettim. Mühendisimiz “bu Bekçi” diyor. Sesi bozulmuş, ama bozulmamış hâli Mizan’ın ses arşivinde olmalı.\n\nHerkes orada ses örneği bırakmak zorunda. Bekçi’nin örneğini bul. Kart numarasını sen biliyorsun, çizelgeyi sen getirdin.',
      'When they cut my broadcast, someone was breathing on the line. I recorded it. Our engineer says “that’s the Keeper”. The voice is distorted, but the clean version should be in Mizan’s voice archive.\n\nEveryone there has to leave a voice sample. Find the Keeper’s. You know the card number. You are the one who brought back the schedule.',
    ],
    done: ['Örnekte tek cümle var: “Sen doğu hattına bak.” Bu sesi tanıyorsun.', 'The sample is one sentence: “You take the east line.” You know this voice.'],
    wrong: ['İndi ama bu Bekçi’nin sesi değil. Bekçi’nin kartı hangisiydi?', 'Downloaded, but this is not the Keeper’s voice. Which card was the Keeper’s?'],
    files: [
      ['kayitlar.txt', 0.1, ['ornek-1  kart W-02\nornek-2  kart W-01\nornek-3  kart G-14\nornek-4  kart W-03\n\nW-03 her gece 03:00’te gelir.', 'ornek-1  card W-02\nornek-2  card W-01\nornek-3  card G-14\nornek-4  card W-03\n\nW-03 arrives at 03:00 every night.']],
      ['ornek-1.wav', 1980, ['“Koridor temiz.”', '“The corridor is clean.”']],
      ['ornek-2.wav', 1980, ['“Bir iki, deneme.”', '“One two, testing.”']],
      ['ornek-3.wav', 1980, ['“Adım Aylin Taş.” Üstü çizilmiş.', '“My name is Aylin Taş.” Crossed out.']],
      ['ornek-4.wav', 1980, ['“Sen doğu hattına bak. Ben çekirdeğe iniyorum.”', '“You take the east line. I’m going down to the core.”']],
    ],
    goal: 'ornek-4.wav', clue: 'kayitlar.txt',
  }),
  job({
    id: 'defternobet', chapter: 5, host: 'mizan-cekirdek-kapi', address: '192.0.2.240', at: [80, 40], layers: [5, 5, 5, 5, 5], gates: [1, 1, 2, 1, 1], window: 20, edr: 4, alarm: 26, siem: 12, soar: 42, bekci: true, trap: 'bekci-kimligi.pdf',
    from: ['Elif Sönmez', 'Elif Sönmez'],
    subject: ['Bir şey saklıyorsun', 'You are hiding something'],
    body: [
      'Ses örneğini bana göndermedin. Seda da soruyor. Ne duydun?\n\nPeki, sorma demeyeceğim ama yardım edeceğim. Bekçi nöbet defterini elle tutuyor ve her gece tarıyor. Şube 07’ye gittiği geceyi hatırlıyorsun, tarihini sen buldun. O gecenin sayfasını getir. Neden gittiğini yazmıştır.',
      'You didn’t send me the voice sample. Seda is asking too. What did you hear?\n\nAll right, I won’t push, but I will help. The Keeper keeps the shift book by hand and scans it every night. You remember the night at branch 07. You found the date yourself. Bring the page for that night. The reason will be on it.',
    ],
    done: ['“Kardeşimin adresini Mizan’ın listesinden sildim. Bir gece daha kazandı.”', '“I removed my sibling’s address from Mizan’s list. That buys one more night.”'],
    wrong: ['İndi ama Şube 07’ye gidilen gece bu değil. İmzalı oturum hangi tarihteydi?', 'Downloaded, but this is not the night at branch 07. What was the date of the signed session?'],
    files: [
      ['etiket.txt', 0.1, ['Sayfalar gece tarihiyle adlandırılır.\nŞube ziyaretleri: 21 Ara şube 03, 27 Ara şube 07, 28 Ara şube 01', 'Pages are named after the night’s date.\nBranch visits: 21 Dec branch 03, 27 Dec branch 07, 28 Dec branch 01']],
      ['sayfa-21.jpg', 1980, ['Şube 03. Kilit bozuk. Kırk dükkânın kaydını 07 adına ben satın aldım, başkasının eline geçmesin.', 'Branch 03. Broken lock. I bought the records of the forty shops under the name 07, so nobody else would get them.']],
      ['sayfa-26.jpg', 1980, ['Kulede. Yağmur.', 'At the tower. Rain.']],
      ['sayfa-27.jpg', 1980, ['Şube 07. Kardeşimin adresini Mizan’ın listesinden sildim. Bir gece daha kazandı.', 'Branch 07. I removed my sibling’s address from Mizan’s list. That buys one more night.']],
      ['sayfa-28.jpg', 1980, ['Şube 01. Bir şey yok.', 'Branch 01. Nothing.']],
    ],
    goal: 'sayfa-27.jpg', clue: 'etiket.txt',
    choice: {
      q: ['Bekçi’nin seni koruduğunu artık biliyorsun. Diğerlerine ne anlatırsın?', 'You now know the Keeper has been protecting you. What do you tell the others?'],
      options: [
        { id: 'anlat', faction: 'sessizhat', text: ['Her şeyi: gizli kalan bir şey olmasın', 'Everything: no more secrets'], after: ['Elif uzun süre yazmadı. Sonra: “Doğru olanı yaptın. Galiba.”', 'Elif did not write for a long time. Then: “You did the right thing. I think.”'] },
        { id: 'sus', faction: 'golgepazar', text: ['Hiçbir şey: bu bilgi değerli', 'Nothing: this is worth something'], after: ['Bilgi sende kaldı. Ağırlığı da.', 'The knowledge stayed with you. So did its weight.'] },
      ],
    },
  }),
  job({
    id: 'bekcioda', chapter: 5, host: 'bekci-odasi', address: '203.0.113.3', at: [78, 8], layers: [5, 5, 5, 5, 5], gates: [1, 1, 1, 2, 1], window: 20, edr: 4, alarm: 26, siem: 12, soar: 44, bekci: true, waf: 'base64',
    pivot: {
      at: 3, hosts: ['ic-kupa1', 'ic-kupa2', 'ic-kule'], target: 'ic-kupa2', clue: 'masa.txt',
      files: [
        ['masa.txt', 0.1, ['Masada iki kupa var. Biri her gece dolar ve boşalır.\nÖteki dokuz yıldır dolu durur, soğur, yeniden doldurulur.\nSeni bekleyen hangisi?', 'There are two mugs on the desk. The first is filled and emptied every night.\nThe second has stood full for nine years. It goes cold and is filled again.\nWhich one is waiting for you?']],
      ],
    },
    from: ['Bekçi', 'The Keeper'],
    subject: ['Odama kadar geldin', 'You have reached my room'],
    body: [
      'Kapıyı kilitlemedim, ama kolay da yapmadım. Buraya gelirken yanında kimse olmadığından emin olmam gerekiyordu.\n\nMasamda iki kupa var. Hangisinin senin olduğunu biliyorsun.\n\nİçeride sana yazılmış dokuz mektup bulacaksın, her yıl için bir tane. Hiçbirini göndermedim. Sonuncusunu al ve bağlantıyı kapatma. Konuşacağız.',
      'I did not lock the door, but I did not make it easy. I had to be sure nobody came with you.\n\nThere are two mugs on my desk. You know which one is yours.\n\nInside are nine letters written to you, one for each year. I never sent any of them. Take the last one, and don’t close the connection. We will talk.',
    ],
    done: ['Hat açık kaldı. Karşıda biri nefes alıyor.', 'The line stayed open. Someone is breathing on the other side.'],
    wrong: ['İndi ama son mektup bu değil. Her yıl için bir mektup yazılmış.', 'Downloaded, but this is not the last letter. There is one for each year.'],
    files: [
      ['liste.txt', 0.1, ['1. yıl: özür\n2. yıl: açıklama\n…\n5. yıl: korku\n…\n8. yıl: vazgeçme\n9. yıl: davet', 'year 1: apology\nyear 2: explanation\n…\nyear 5: fear\n…\nyear 8: giving up\nyear 9: invitation']],
      ['mektup-1.txt', 1800, ['Seni bıraktığım için özür dilerim.', 'I am sorry I left you.']],
      ['mektup-2.txt', 1800, ['Kurula ağı anlatmaya çağırdılar, odadan Bekçi adayı olarak çıktım. Oy vermedim. Ertesi gece adımı silmesem ikimizi de sileceklerdi.', 'They called me in to explain the network to the board, and I left the room as a candidate for Keeper. I did not vote. The next night, if I had not deleted my name, they would have deleted us both.']],
      ['mektup-5.txt', 1800, ['Bu yıl bir mahalle dört dakika karanlıkta kaldı. Ellerim titredi. O on bir günü kimse bir daha yaşamasın diye buradayım. Kapıyı ben tutarsam kapanmaz sanıyorum. Yalanı da ben koruyorum. Onu da biliyorum.', 'This year one district went dark for four minutes. My hands shook. I stay so that nobody has to live through those eleven days again. I tell myself the door won’t close while I am holding it. I am guarding the lie too. I know that.']],
      ['mektup-8.txt', 1800, ['Belki de aramayı bıraktın. Umarım.', 'Maybe you have stopped looking. I hope so.']],
      ['mektup-9.txt', 1800, ['Nermin Hanım’ın borçlarının silinmesini durduramadım, kayda yalnızca bir not bırakabildim: gören sessiz kalsın. Sen kalmamışsın. Aracımı çalıştırmışsın. Gel.', 'I could not stop them wiping Nermin’s credit book. All I could do was leave a note in the log, telling whoever saw it to stay quiet. You didn’t. You started my tool. Come.']],
    ],
    goal: 'mektup-9.txt', clue: 'liste.txt', video: 'bekci',
  }),
];
