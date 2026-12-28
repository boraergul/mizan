import { job } from './job';

/** Topluluklara özel görevler; her topluluğun ikincisi kendi uygulamasını kazandırır. */
export const factionJobs = [
  job({
    id: 'ak1', chapter: 2, faction: 'acikkapi', host: 'su-idaresi', address: '192.0.2.44', at: [62, 30], layers: [2, 2, 2], edr: 8,
    from: ['Açık Kapı, Martı', 'Open Door, Gull'],
    subject: ['Kırmadan gir', 'Get in without breaking anything'],
    body: [
      'Hoş geldin. Bizim kuralımız kısa: açığı bul, sahibine söyle, hiçbir şeyi bozma.\n\nSu idaresinin vana sistemi herkese açık duruyor. Bunu kanıtlamak için yalnızca yapılandırma dosyasını al. Vana dosyalarına dokunursan bir mahalle susuz kalır.',
      'Welcome. Our rule is short: find the flaw, tell the owner, break nothing.\n\nThe water authority’s valve system is open to anyone. To prove it, take only the configuration file. If you touch the valve files, a whole district loses water.',
    ],
    done: ['Su idaresi açığı kapattı ve teşekkür etti. Bu ender olur.', 'The water authority closed the flaw and said thank you. That is rare.'],
    wrong: ['İndi ama bu bir vana dosyası. Yapılandırma dosyasını bul.', 'Downloaded, but this is a valve file. Find the configuration file.'],
    files: [
      ['dosya-rehberi.txt', 0.1, ['v ile başlayanlar vana, a ile başlayan ayar dosyasıdır.\nAyar dosyasının sürümü 4 olmalı, 3 eskidir.', 'Files starting with v are valves, a is for settings.\nThe settings file should be version 4. Version 3 is old.']],
      ['a-ayar-3.cfg', 18, ['eski ayar', 'old settings']],
      ['a-ayar-4.cfg', 18, ['parola: yok', 'password: none']],
      ['v-kuzey.bin', 18, ['vana, açık', 'valve, open']],
      ['v-guney.bin', 18, ['vana, açık', 'valve, open']],
    ],
    goal: 'a-ayar-4.cfg', clue: 'dosya-rehberi.txt',
  }),
  job({
    id: 'ak2', chapter: 3, faction: 'acikkapi', host: 'kan-bankasi', address: '198.51.100.71', at: [70, 32], layers: [3, 3, 3, 3], edr: 6, alarm: 30,
    from: ['Açık Kapı, Martı', 'Open Door, Gull'],
    subject: ['Yanlış kan', 'The wrong blood'],
    body: [
      'Derya Aslan’ın hikâyesini duyduk. Tek değilmiş. Kan bankasında Defter eşitlemesinden sonra değişen onlarca kayıt var.\n\nDeğişiklikten önceki son dökümü getir, düzeltilmiş listeyi hastanelere biz dağıtırız. Karşılığında sana Sessiz Kırıcı’yı veriyoruz: parola denerken neredeyse hiç ses çıkarmaz.',
      'We heard Derya Aslan’s story. She is not the only one. Dozens of records at the blood bank changed after a Ledger sync.\n\nBring us the last export from before the change and we will send the corrected list to the hospitals. In return you get Quiet Cracker: it makes almost no noise while it tries passwords.',
    ],
    done: ['Liste on bir hastaneye ulaştı. Sessiz Kırıcı artık senin.', 'The list reached eleven hospitals. Quiet Cracker is yours.'],
    wrong: ['İndi ama bu döküm değişiklikten sonra alınmış. Eşitleme saatine bak.', 'Downloaded, but this export was made after the change. Check the sync time.'],
    files: [
      ['islem.txt', 0.1, ['5 Ara 02:00  döküm 1\n5 Ara 03:00  döküm 2\n5 Ara 03:12  Defter eşitleme\n5 Ara 04:00  döküm 3', '5 Dec 02:00  export 1\n5 Dec 03:00  export 2\n5 Dec 03:12  Ledger sync\n5 Dec 04:00  export 3']],
      ['dokum-1.csv', 30, ['son bağışlar eksik', 'latest donations missing']],
      ['dokum-2.csv', 30, ['tam liste', 'full list']],
      ['dokum-3.csv', 30, ['38 satır farklı', '38 rows differ']],
    ],
    goal: 'dokum-2.csv', clue: 'islem.txt',
  }),
  job({
    id: 'ak3', chapter: 5, faction: 'acikkapi', host: 'sinyal-merkezi', address: '203.0.113.155', at: [66, 24], layers: [5, 5, 5, 5, 4], edr: 4, alarm: 28, siem: 12,
    from: ['Açık Kapı, Martı', 'Open Door, Gull'],
    subject: ['Kesintide kim nereye gidecek', 'Where people go when the lights go out'],
    body: [
      'Kısa kesintiler uzarsa trafik ışıkları söner, ambulanslar yolda kalır. Sinyal merkezinde elle yönetim planı var ama kimseye dağıtılmamış.\n\nKış planını getir. Basıp her kapıya asacağız. Bu kez bir açığı değil, bir boşluğu kapatıyoruz.',
      'If the short outages get longer, the traffic lights go out and ambulances get stuck. The signal centre has a manual plan, but nobody ever handed it out.\n\nBring us the winter plan. We will print it and put it on every door. This time we are not closing a flaw. We are filling a gap.',
    ],
    done: ['Plan bir gecede her apartmanın kapısındaydı.', 'By morning the plan was on every building’s door.'],
    wrong: ['İndi ama bu kış planı değil. Planların geçerli olduğu aylara bak.', 'Downloaded, but this is not the winter plan. Check which months each plan covers.'],
    files: [
      ['gecerlilik.txt', 0.1, ['plan-x  Mart-Mayıs\nplan-y  Aralık-Şubat\nplan-z  Haziran-Ağustos', 'plan-x  March-May\nplan-y  December-February\nplan-z  June-August']],
      ['plan-x.pdf', 60, ['bahar', 'spring']], ['plan-y.pdf', 60, ['kış', 'winter']], ['plan-z.pdf', 60, ['yaz', 'summer']],
    ],
    goal: 'plan-y.pdf', clue: 'gecerlilik.txt',
  }),
  job({
    id: 'gp1', chapter: 2, faction: 'golgepazar', host: 'mezat-evi', address: '192.0.2.99', at: [58, 84], layers: [2, 2, 2], alarm: 24,
    from: ['Gölge Pazar, Terazi', 'Shadow Market, Scales'],
    subject: ['Rakipten önce', 'Before the competition'],
    body: [
      'Duygusal değiliz, dakikiz. Mezat evi yarınki açılış fiyatlarını bu gece yükledi. Aynı dosyayı isteyen bir rakip daha var, bu yüzden takip erken başlayacak.\n\nBize yalnızca gemi parçalarının fiyat listesi lazım. Antikalarla uğraşma, onların pazarı öldü.',
      'We are not sentimental, we are punctual. The auction house uploaded tomorrow’s opening prices tonight. A competitor wants the same file, so tracking will start early.\n\nWe only need the price list for ship parts. Don’t bother with antiques, that market is dead.',
    ],
    done: ['Rakip yedi dakika geç kaldı. Payın hesabında.', 'The competitor was seven minutes late. Your share is in your account.'],
    wrong: ['İndi ama bu gemi parçalarının listesi değil. Salon planına bak.', 'Downloaded, but this is not the list for ship parts. Check the room plan.'],
    files: [
      ['salonlar.txt', 0.1, ['salon 1  antika\nsalon 2  mobilya\nsalon 3  gemi parçaları', 'room 1  antiques\nroom 2  furniture\nroom 3  ship parts']],
      ['fiyat-1.csv', 18, ['vazo', 'vases']], ['fiyat-2.csv', 18, ['koltuk', 'sofas']], ['fiyat-3.csv', 18, ['pervane, çapa', 'propellers, anchors']],
    ],
    goal: 'fiyat-3.csv', clue: 'salonlar.txt',
  }),
  job({
    id: 'gp2', chapter: 3, faction: 'golgepazar', host: 'sigorta-havuzu', address: '203.0.113.99', at: [90, 64], layers: [3, 3, 3, 3], edr: 6, alarm: 26,
    from: ['Gölge Pazar, Terazi', 'Shadow Market, Scales'],
    subject: ['Yanmadan sigortalanan depo', 'Insured just before it burns'],
    body: [
      'Limanda bir depo yakında yanacak. Bunu nereden mi biliyoruz? Çünkü sahibi sigortasını üç katına çıkardı. Bu bilgiyi doğru kişiye satacağız.\n\nPoliçeyi getir. Karşılığında İkili’yi veriyoruz: hem güvenlik duvarını hem kimliği geçen tek uygulama. Biraz yavaş ama bellekten kazandırır.',
      'A warehouse in the harbour is going to burn soon. How do we know? The owner just tripled its insurance. We will sell that to the right person.\n\nBring us the policy. In return you get Double: one app that passes both the firewall and identity. It is a little slow, but it saves memory.',
    ],
    done: ['Poliçe satıldı. Depo yanmadı, çünkü alıcı itfaiyeydi. İkili artık senin.', 'The policy was sold. The warehouse never burned, because the buyer was the fire brigade. Double is yours.'],
    wrong: ['İndi ama bu poliçenin bedeli artmamış. Değişiklik listesine bak.', 'Downloaded, but this policy’s value did not go up. Check the list of changes.'],
    files: [
      ['degisiklik.txt', 0.1, ['police-210  bedel aynı\npolice-214  bedel x3, onay: acele\npolice-219  bedel yarıya indi', 'police-210  value unchanged\npolice-214  value x3, approval: urgent\npolice-219  value halved']],
      ['police-210.pdf', 30, ['balık hali', 'fish market']], ['police-214.pdf', 30, ['depo 12, liman', 'warehouse 12, harbour']], ['police-219.pdf', 30, ['eski iskele', 'old pier']],
    ],
    goal: 'police-214.pdf', clue: 'degisiklik.txt',
  }),
  job({
    id: 'gp3', chapter: 5, faction: 'golgepazar', host: 'mum-fabrikasi', address: '198.51.100.140', at: [94, 70], layers: [5, 5, 5, 4, 5], edr: 4, alarm: 24, soar: 44,
    from: ['Gölge Pazar, Terazi', 'Shadow Market, Scales'],
    subject: ['Karanlığın fiyatı', 'The price of darkness'],
    body: [
      'Kesintiler başlayınca şehirde ne satılır? Mum, pil, jeneratör. Birisi hepsini şimdiden toplamış. Kim olduğunu bilirsek ondan önce fiyat koyarız.\n\nEn büyük siparişin faturasını getir. Bir uyarı: buranın güvenliği bir mum fabrikası için fazla iyi.',
      'What sells when the outages start? Candles, batteries, generators. Someone has already bought them all up. If we know who, we can set the price first.\n\nBring us the invoice for the biggest order. One warning: security here is too good for a candle factory.',
    ],
    done: ['Alıcı Mizan’mış. Terazi ilk kez küfretti ve mumları maliyetine dağıttı.', 'The buyer was Mizan. Scales swore for the first time, then gave the candles away at cost.'],
    wrong: ['İndi ama en büyük sipariş bu değil. Koli sayılarına bak.', 'Downloaded, but this is not the biggest order. Look at the box counts.'],
    files: [
      ['siparisler.txt', 0.1, ['f-01  120 koli\nf-02  4.000 koli\nf-03  900 koli', 'f-01  120 boxes\nf-02  4,000 boxes\nf-03  900 boxes']],
      ['f-01.pdf', 60, ['bir otel', 'a hotel']], ['f-02.pdf', 60, ['Mizan', 'Mizan']], ['f-03.pdf', 60, ['belediye', 'the city']],
    ],
    goal: 'f-02.pdf', clue: 'siparisler.txt',
  }),
  job({
    id: 'sh1', chapter: 3, faction: 'sessizhat', host: 'afis-basimevi', address: '192.0.2.133', at: [64, 66], limit: 60, layers: [3, 3, 3], edr: 6,
    from: ['Sessiz Hat', 'Silent Line'],
    subject: ['Kimse duymadan', 'Without a sound'],
    body: [
      'Burada ad yok, soru yok. Bizim için tek ölçü sessizliktir: bu hedefte iz sınırı düşük.\n\nBasımevi, Mizan’ın yeni afişlerini basıyor. Kalıplardan biri henüz onaylanmamış, üstünde gerçek bir cümle kalmış. O kalıbı getir, biz çoğaltırız.',
      'No names here, and no questions. We measure one thing, and that is silence: the trace limit on this target is low.\n\nThe print shop is printing Mizan’s new posters. One of the plates has not been approved yet, and a true sentence was left on it. Bring us that plate and we will make copies.',
    ],
    done: ['Sabah bütün duvarlarda aynı cümle vardı: “Hatırlamıyorsan sor.”', 'By morning the same sentence was on every wall: “If you don’t remember, ask.”'],
    wrong: ['İndi ama bu kalıp onaylanmış. Onay bekleyeni bul.', 'Downloaded, but this plate was approved. Find the one still waiting.'],
    files: [
      ['onay.txt', 0.1, ['kalip-1  onaylandı\nkalip-2  onaylandı\nkalip-3  bekliyor: “bu cümle ne demek?”', 'kalip-1  approved\nkalip-2  approved\nkalip-3  waiting: “what does this sentence mean?”']],
      ['kalip-1.tif', 26, ['Defter sizi hatırlar.', 'The Ledger remembers you.']], ['kalip-2.tif', 26, ['Dokuz güvenli yıl.', 'Nine safe years.']], ['kalip-3.tif', 26, ['Hatırlamıyorsan sor.', 'If you don’t remember, ask.']],
    ],
    goal: 'kalip-3.tif', clue: 'onay.txt',
  }),
  job({
    id: 'sh2', chapter: 4, faction: 'sessizhat', host: 'kule-verici', address: '203.0.113.118', at: [68, 16], limit: 80, layers: [4, 4, 4, 4, 3], edr: 5, alarm: 30,
    pivot: {
      at: 2, hosts: ['ic-anten', 'ic-studyo'], target: 'ic-anten', clue: 'sema.txt',
      files: [['sema.txt', 0.1, ['Stüdyo yalnızca kaydeder.\nYayın antenden çıkar.', 'The studio only records.\nThe broadcast leaves from the antenna.']]],
    },
    from: ['Sessiz Hat', 'Silent Line'],
    subject: ['Bir frekans ödünç al', 'Borrow a frequency'],
    body: [
      'Şehrin verici kulesinde kullanılmayan bir frekans var. Onu alırsak Mizan bizi susturamaz.\n\nBoş frekansın anahtarını getir. Karşılığı Fısıltı: açıkken bağlı kaldığın süre yarı yarıya az iz bırakır. Sessiz olana sessizlik yakışır.',
      'There is an unused frequency on the city’s transmitter tower. If we have it, Mizan can’t silence us.\n\nBring us the key to the empty frequency. In return you get Whisper: while it runs, the time you stay connected leaves half the trace. Silence suits the silent.',
    ],
    done: ['Frekans bizim. Fısıltı artık senin.', 'The frequency is ours. Whisper is yours.'],
    wrong: ['İndi ama bu frekans dolu. Yayın listesine bak.', 'Downloaded, but this frequency is in use. Check the broadcast list.'],
    files: [
      ['yayinlar.txt', 0.1, ['88,2  Körfez FM\n91,0  Mizan Haber\n96,4  \n101,7  hava durumu', '88.2  Bay FM\n91.0  Mizan News\n96.4  \n101.7  weather']],
      ['f-882.key', 40, ['Körfez FM', 'Bay FM']], ['f-910.key', 40, ['Mizan Haber', 'Mizan News']], ['f-964.key', 40, ['sessizlik', 'silence']], ['f-1017.key', 40, ['hava', 'weather']],
    ],
    goal: 'f-964.key', clue: 'yayinlar.txt',
  }),
  job({
    id: 'sh3', chapter: 5, faction: 'sessizhat', host: 'hafiza-muzesi', address: '192.0.2.222', at: [56, 14], limit: 85, layers: [5, 5, 5, 5, 5], edr: 4, alarm: 30, siem: 12,
    from: ['Sessiz Hat', 'Silent Line'],
    subject: ['Müzedeki boş çerçeve', 'The empty frame in the museum'],
    body: [
      'Kesinti müzesinde boş bir çerçeve var. Altında “kayıp eser” yazıyor. Aslında kayıp değil, kaldırılmış: Kesinti’den önceki son nüfus sayımının fotoğrafı.\n\nDepo kaydında çerçevenin numarası var. O fotoğrafı getir. İnsanlar kendi yüzlerini görsün.',
      'There is an empty frame in the Outage Museum, labelled “lost work”. It is not lost, it was removed: a photograph of the last census before the Outage.\n\nThe storage list has the frame’s number. Bring us that photograph. Let people see their own faces.',
    ],
    done: ['Fotoğraf yayınlandı. Bütün gece insanlar birbirini aradı: “Bu sensin.”', 'The photograph went out. All night people called each other: “That’s you.”'],
    wrong: ['İndi ama kaldırılan fotoğraf bu değil. Çerçeve numarasını bul.', 'Downloaded, but this is not the photograph they removed. Find the frame number.'],
    files: [
      ['depo.txt', 0.1, ['çerçeve 4: sergide\nçerçeve 7: “uygunsuz” notuyla depoya\nçerçeve 9: tamirde', 'frame 4: on display\nframe 7: to storage, marked “unsuitable”\nframe 9: being repaired']],
      ['foto-4.raw', 60, ['liman', 'harbour']], ['foto-7.raw', 60, ['iki milyona yakın yüz', 'almost two million faces']], ['foto-9.raw', 60, ['kule yapılırken', 'the tower being built']],
    ],
    goal: 'foto-7.raw', clue: 'depo.txt',
  }),
];
