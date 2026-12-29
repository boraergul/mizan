import { job } from './job';

/** 2. bölüm, Mahalle Ağı: aynı imza Mizan'a ait bir sistemde, dünkü tarihle çıkıyor. */
export const chapter2 = [
  job({
    id: 'nakliye', chapter: 2, host: 'rihtim-nakliye', address: '192.0.2.77', at: [76, 44], limit: 70, layers: [1, 1, 1], edr: 8,
    from: ['Cem Aras, Rıhtım Nakliye', 'Cem Aras, Quay Haulage'],
    subject: ['Teslim ettim, etmedi diyorlar', 'I delivered it, they say I didn’t'],
    body: [
      'Sami söyledi, işini temiz yapıyormuşsun. Kamyoncuyum, plakam KF 431. Geçen perşembe bir kasa ilacı elden teslim ettim. Defter’de o teslimat yok, ehliyetimi askıya aldılar.\n\nTeslimat listesini bana getir. Hangi vardiyada olduğunu dosyalardan bulursun. Bu şirket EDR kurmuş: içeride uzun çalışan her programı yakalayıp kapatıyor.',
      'Sami says your work is clean. I drive a truck, plate KF 431. Last Thursday I delivered a crate of medicine by hand. The Ledger has no such delivery, so they suspended my licence.\n\nBring me the delivery list. The files will tell you which shift. This company runs EDR: it catches and closes any program that runs too long inside.',
    ],
    done: ['Yakalanmadan çıktın. Cem Aras ödemeyi gönderdi.', 'You got out clean. Cem Aras has sent the payment.'],
    wrong: ['İndi ama KF 431 plakası içinde yok. Cem hangi vardiyada çalışıyor?', 'Downloaded, but plate KF 431 is not in it. Which shift does Cem work?'],
    files: [
      ['araclar.txt', 0.1, ['plaka    sürücü        vardiya\nKF 118   Nuri Tan      sabah\nKF 260   Seda Koç      öğle\nKF 431   Cem Aras      gece', 'plate    driver        shift\nKF 118   Nuri Tan      morning\nKF 260   Seda Koç      noon\nKF 431   Cem Aras      night']],
      ['mola.txt', 0.1, ['Mola listesi. Gece vardiyası 02:00, sabah 09:30, öğle 15:00.\nMakine dairesine çay götürmeyin, EDR ajanı su ısıtıcısını bile virüs sandı.', 'Break times. Night shift 02:00, morning 09:30, noon 15:00.\nNo tea in the machine room. The EDR agent thought the kettle was a virus.']],
      ['teslimat-sabah.csv', 20, ['07:40  KF 118  12 kasa meyve    teslim\n08:15  KF 118  4 kasa kâğıt     teslim', '07:40  KF 118  12 crates fruit   delivered\n08:15  KF 118  4 crates paper    delivered']],
      ['teslimat-ogle.csv', 20, ['12:20  KF 260  8 kasa deterjan  teslim\n13:05  KF 260  2 kasa cam       teslim', '12:20  KF 260  8 crates soap     delivered\n13:05  KF 260  2 crates glass    delivered']],
      ['teslimat-gece.csv', 20, ['01:10  KF 431  1 kasa ilaç      teslim, imza: Dr. Akın\n03:12  Defter eşitleme: 1 satır silindi', '01:10  KF 431  1 crate medicine  delivered, signed: Dr. Akın\n03:12  Ledger sync: 1 row deleted']],
    ],
    goal: 'teslimat-gece.csv', clue: 'araclar.txt',
  }),
  job({
    id: 'ruhsat', chapter: 2, host: 'ruhsat-dairesi', address: '198.51.100.63', at: [80, 26], limit: 75, layers: [1, 1, 2], edr: 8,
    from: ['Kemal Uçar, Taş Fırın', 'Kemal Uçar, Stone Oven Bakery'],
    subject: ['Fırınımı mühürlediler', 'They sealed my bakery'],
    body: [
      'Dün gece çarşıdaki kırk dükkânın ruhsatı aynı anda geçersiz oldu. Benimki de. Yirmi iki yıldır ekmek yapıyorum, bugün suç işliyormuşum.\n\nRuhsat dairesinde her karar bir tutanakla başlar. Çarşı sokağının tutanağını bul. Kim istemiş, görelim.',
      'Last night forty shops in the market lost their licences at the same moment. Mine too. I have been baking bread for twenty-two years, and today it is a crime.\n\nAt the licence office every decision starts with a minute sheet. Find the one for Market Street. Let’s see who asked for this.',
    ],
    done: ['Tutanakta talep eden kısmı boş. Kemal Usta yine de ödedi, yanına iki ekmek koydu.', 'The “requested by” line is blank. Kemal paid anyway and added two loaves.'],
    wrong: ['İndi ama bu tutanak çarşının tutanağı değil. Sokakların bölge kodlarına bak.', 'Downloaded, but this is not the sheet for the market. Check the district codes.'],
    files: [
      ['bolgeler.txt', 0.1, ['kod   yer\nB1    Sahil yolu\nB2    Tersane\nB3    Hal\nB4    Çarşı sokağı', 'code  place\nB1    Shore road\nB2    Shipyard\nB3    Wholesale market\nB4    Market Street']],
      ['memur.txt', 0.1, ['Tutanakları ben yazmadım. Sabah geldiğimde dosyadaydılar ve altlarında benim imzam vardı. Kendi imzamı tanırım. Benimki değildi.', 'I did not write those sheets. They were in the file when I arrived, with my signature on them. I know my own signature. It was not mine.']],
      ['tutanak-b1.pdf', 20, ['B1. 2 ruhsat yenilendi.', 'B1. 2 licences renewed.']],
      ['tutanak-b2.pdf', 20, ['B2. İşlem yok.', 'B2. No action.']],
      ['tutanak-b3.pdf', 20, ['B3. 5 ruhsat yenilendi.', 'B3. 5 licences renewed.']],
      ['tutanak-b4.pdf', 20, ['B4. 40 ruhsat iptal edildi. Saat 03:12.\ntalep eden: \ngerekçe: kayıt bütünlüğü', 'B4. 40 licences cancelled. 03:12.\nrequested by: \nreason: record integrity']],
    ],
    goal: 'tutanak-b4.pdf', clue: 'bolgeler.txt',
    choice: {
      q: ['Tutanakta kırk esnafın bütün bilgileri var. Bu dosyayla ne yaparsın?', 'The sheet lists everything about forty shopkeepers. What do you do with it?'],
      options: [
        { id: 'esnaf', faction: 'acikkapi', text: ['Kopyasını kırk esnafın hepsine gönder', 'Send a copy to all forty shopkeepers'], after: ['Akşama çarşıda ortak bir itiraz dilekçesi dolaşıyordu.', 'By evening a joint appeal was going around the market.'] },
        { id: 'pazar', faction: 'golgepazar', text: ['Listeyi bir emlakçıya sat', 'Sell the list to a property agent'], after: ['Alıcı iyi ödedi. Dükkânların kaça gideceğini şimdiden hesaplıyor.', 'The buyer paid well and is already working out what the shops will go for.'] },
      ],
    },
  }),
  job({
    id: 'arsiv', chapter: 2, host: 'belediye-arsivi', address: '203.0.113.200', at: [80, 68], layers: [2, 2, 2], edr: 8, alarm: 30,
    from: ['Elif Sönmez, belediye arşivi', 'Elif Sönmez, city archive'],
    subject: ['Defter’i kim düzeltiyor?', 'Who is editing the Ledger?'],
    body: [
      'Müşterilerinin hepsi bu hafta arşive geldi. Kayıtları gece, aynı yerden değiştirilmiş. Nermin Hanım’ın borçlarının silindiği gecenin eşitleme kaydını bana getir.\n\nArşivi Mizan koruyor. Fazla iz bırakırsan bağlantını geriye doğru takip ederler. Yolu uzatmak için araya proxy koy, takibi görmek için Gözcü’yü aç. Seni evinde bulmasınlar.',
      'All your clients came to the archive this week. Their records were changed at night, from the same place. Bring me the sync log for the night Nermin’s credit book was wiped.\n\nMizan guards the archive. Leave too much trace and they will follow your connection backwards. Put proxies in between to make the path longer, and run Watcher to see the tracking. Don’t let them find you at home.',
    ],
    done: ['Yakalanmadan çıktın. Elif Sönmez ödemeyi gönderdi.', 'You got out clean. Elif Sönmez has sent the payment.'],
    wrong: ['İndi ama o gecenin kaydı değil. Nermin’in borçları hangi gece silinmişti?', 'Downloaded, but it is not that night’s log. Which night was Nermin’s credit book wiped?'],
    files: [
      ['okubeni.txt', 0.1, ['Eşitleme kayıtları gün numarasıyla saklanır: esitleme-GG.log\nEşitleme her gece 03:12’de başlar. Kaynak sütunu sorulmaz.', 'Sync logs are kept by day number: esitleme-DD.log\nThe sync starts every night at 03:12. Do not ask about the source column.']],
      ['nobet.txt', 0.1, ['14 Kasım nöbeti: Elif S.\nGece 03:12. Liman Kırtasiye için 212 satır değişti. Kimse bir şey girmedi, ekran kendi kendine aktı.', 'Night shift, 14 November: Elif S.\n03:12. 212 rows changed for Harbour Stationery. Nobody typed anything. The screen scrolled by itself.']],
      ['esitleme-07.log', 30, ['07 Kas 03:12  kaynak: mizan-07   0 satır', '07 Nov 03:12  source: mizan-07   0 rows']],
      ['esitleme-11.log', 30, ['11 Kas 03:12  kaynak: mizan-07   3 satır', '11 Nov 03:12  source: mizan-07   3 rows']],
      ['esitleme-14.log', 30, ['14 Kas 03:12  kaynak: mizan-07   212 satır\n14 Kas 03:13  not: “Bunu gören olursa sessiz kalsın. D.”', '14 Nov 03:12  source: mizan-07   212 rows\n14 Nov 03:13  note: “If anyone sees this, stay quiet. D.”']],
    ],
    goal: 'esitleme-14.log', clue: 'nobet.txt',
  }),
  job({
    id: 'carsi', chapter: 2, host: 'carsi-dernegi', address: '192.0.2.104', at: [70, 48], layers: [2, 2, 2], alarm: 30,
    from: ['Hülya Er, çarşı derneği', 'Hülya Er, market association'],
    subject: ['Kepenkleri biz indirmedik', 'We did not close the shutters'],
    body: [
      'Bu sabah çarşıdaki bütün kepenkler kendiliğinden indi. Mizan “esnaf grev yaptı” diye haber geçti. Biz grev yapmadık, içeride kaldık.\n\nKepenkler derneğin sisteminden yönetiliyor. Saat altıda gelen komutun kaydını bul. Komut bizden çıkmadıysa bunu göstermem gerek.',
      'This morning every shutter in the market came down by itself. Mizan reported that “shopkeepers are on strike”. We were not on strike. We were locked in.\n\nThe shutters run from the association’s system. Find the log for the command that arrived at six. If it did not come from us, I need to show that.',
    ],
    done: ['Hülya Er kaydı kapısına astı. Mizan haberi düzeltmedi.', 'Hülya Er pinned the log to her door. Mizan did not correct the story.'],
    wrong: ['İndi ama saat altının komutu bu dosyada değil. Dosyalar vardiya vardiya ayrılmış.', 'Downloaded, but the six o’clock command is not in it. The files are split by shift.'],
    files: [
      ['duzen.txt', 0.1, ['Kayıt dosyaları:\nkepenk-1  gece yarısından 04:00’e\nkepenk-2  04:00’ten 08:00’e\nkepenk-3  08:00’den öğlene\nkepenk-4  öğleden sonra', 'Log files:\nkepenk-1  midnight to 04:00\nkepenk-2  04:00 to 08:00\nkepenk-3  08:00 to noon\nkepenk-4  afternoon']],
      ['sikayet.txt', 0.1, ['Kepenk 17 hâlâ takılıyor. İçeride kalan kedi iyi, balıkçı besliyor.', 'Shutter 17 still sticks. The cat trapped inside is fine, the fishmonger is feeding it.']],
      ['kepenk-1.log', 24, ['00:10  kontrol, sorun yok', '00:10  check, all fine']],
      ['kepenk-2.log', 24, ['06:00  hepsi kapat   kaynak: mizan-07\n06:00  yerel iptal reddedildi', '06:00  close all     source: mizan-07\n06:00  local override refused']],
      ['kepenk-3.log', 24, ['11:40  hepsi aç      kaynak: mizan-07', '11:40  open all      source: mizan-07']],
      ['kepenk-4.log', 24, ['kayıt yok', 'no entries']],
    ],
    goal: 'kepenk-2.log', clue: 'duzen.txt',
  }),
  job({
    id: 'kredi', chapter: 2, host: 'kiyi-bankasi', address: '198.51.100.120', at: [86, 44], layers: [2, 2, 2], edr: 8, alarm: 30, trap: 'musteri-parolalari.txt',
    from: ['Meral Gün', 'Meral Gün'],
    subject: ['Kredi notum sıfır', 'My credit score is zero'],
    body: [
      'Kızımın okul taksitini ödeyemiyorum, çünkü banka bana artık hesap açmıyor. Kredi notum bir gecede sıfıra inmiş. Yirmi yıldır tek borcum olmadı.\n\nBankanın puan dosyalarında eski notum durmalı. Bir arkadaşım uyardı: orada, girenleri yakalamak için konmuş sahte dosyalar varmış. Adına kanma.',
      'I can’t pay my daughter’s school fees because the bank won’t give me an account any more. My credit score dropped to zero overnight. I have not had a single debt in twenty years.\n\nMy old score should still be in the bank’s files. A friend warned me: they keep fake files there to catch intruders. Don’t fall for the name.',
    ],
    done: ['Meral Hanım’ın eski puanı elinde. Ödemeyi iki parça hâlinde gönderdi.', 'Meral has her old score back. She sent the payment in two parts.'],
    wrong: ['İndi ama Meral Gün’ün eski puanı bu dosyada değil. Müşteri numarasını ve ayı bul.', 'Downloaded, but Meral Gün’s old score is not in it. Work out her customer number and the month.'],
    files: [
      ['ic-uyari.txt', 0.1, ['Güvenlik ekibinden: musteri-parolalari.txt bir honeypot’tur. Çalışanlar açmasın, alarm bize düşer.', 'From the security team: musteri-parolalari.txt is a honeypot. Staff must not open it, the alarm comes to us.']],
      ['musteri.txt', 0.1, ['Meral Gün, müşteri 7\nNot: puanı kasım eşitlemesinde değişti, önceki ay normaldi.', 'Meral Gün, customer 7\nNote: score changed in the November sync, the month before was normal.']],
      ['puan-eylul.csv', 26, ['müşteri 7: kayıt taşınmış, bkz. sonraki ay', 'customer 7: record moved, see next month']],
      ['puan-ekim.csv', 26, ['müşteri 7: 812', 'customer 7: 812']],
      ['puan-kasim.csv', 26, ['müşteri 7: 0', 'customer 7: 0']],
    ],
    goal: 'puan-ekim.csv', clue: 'musteri.txt',
    choice: {
      q: ['Bankanın tuzak dosyasının nasıl çalıştığını çözdün. Bu bilgiyi kime verirsin?', 'You worked out how the bank’s trap file works. Who gets that knowledge?'],
      options: [
        { id: 'uyar', faction: 'acikkapi', text: ['Müşterilere puanlarının değiştiğini duyur', 'Tell the customers their scores were changed'], after: ['Bankanın önünde sabah altı yüz kişi vardı.', 'There were six hundred people outside the bank the next morning.'] },
        { id: 'pazarla', faction: 'golgepazar', text: ['Tuzağın haritasını pazara koy', 'Put a map of the trap on the market'], after: ['İlk gün on dört kez satıldı.', 'It sold fourteen times on the first day.'] },
      ],
    },
  }),
  job({
    id: 'sube', chapter: 2, host: 'mizan-sube-07', address: '203.0.113.107', at: [88, 72], layers: [2, 2, 2], edr: 8, alarm: 28, trap: 'yonetici-anahtari.pem',
    from: ['Elif Sönmez, belediye arşivi', 'Elif Sönmez, city archive'],
    subject: ['mizan-07 bir makine', 'mizan-07 is a machine'],
    body: [
      'Bütün değişiklikler aynı kaynaktan geliyor: mizan-07. Tersanenin arkasındaki küçük şubenin makinesi. Dün gece orada biri çalışmış.\n\nDünün oturum kaydını getir. Bugün ayın 28’i. Kayıtların altında kimin imzası olduğunu görmek istiyorum.\n\nBunu sana yazdığımı kimseye söyleme. Bugün masamın yerini değiştirdiler.',
      'Every change comes from the same source: mizan-07. It is a machine in the small branch behind the shipyard. Someone was working there last night.\n\nBring me yesterday’s session log. Today is the 28th. I want to see whose signature is under those records.\n\nTell no one I wrote to you. They moved my desk today.',
    ],
    done: ['Kayıt sende. İmza, Deniz’in imzası. Tarih, dün.', 'You have the log. The signature is Deniz’s. The date is yesterday.'],
    wrong: ['İndi ama dünün kaydı değil. Bugün ayın kaçı?', 'Downloaded, but it is not yesterday’s log. What is today’s date?'],
    files: [
      ['pano.txt', 0.1, ['yonetici-anahtari.pem dosyasına dokunan, güvenliğe ifade verir.\nOturum kayıtları gün numarasıyla saklanır.\nŞube 07’de gece çalışan yoktur. Işığı açık unutmayın.', 'Anyone who touches yonetici-anahtari.pem will answer to security.\nSession logs are kept by day number.\nBranch 07 has no night staff. Do not leave the light on.']],
      ['oturum-25.log', 26, ['25 Ara  oturum yok', '25 Dec  no session']],
      ['oturum-26.log', 26, ['26 Ara 03:12  otomatik eşitleme', '26 Dec 03:12  automatic sync']],
      ['oturum-27.log', 26, ['27 Ara 03:12  otomatik eşitleme durduruldu\n27 Ara 03:14  elle düzeltme, 1 satır\n27 Ara 03:15  oturum kapandı\n\n— D.', '27 Dec 03:12  automatic sync stopped\n27 Dec 03:14  manual correction, 1 row\n27 Dec 03:15  session closed\n\n— D.']],
      ['oturum-28.log', 26, ['28 Ara 03:12  otomatik eşitleme', '28 Dec 03:12  automatic sync']],
    ],
    goal: 'oturum-27.log', clue: 'pano.txt', video: 'dun',
  }),
];
