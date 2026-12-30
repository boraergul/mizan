import { job } from './job';

/** 3. bölüm, Veri Pazarı: Deniz'in silinmeden önceki son kaydı satılık. */
export const chapter3 = [
  job({
    id: 'ilan', chapter: 3, host: 'kayip-esya', address: '198.51.100.14', at: [60, 88], layers: [2, 2, 2], edr: 8, alarm: 30,
    from: ['Elif Sönmez', 'Elif Sönmez'],
    subject: ['Şehri satıyorlar', 'They are selling the city'],
    body: [
      'Bir pazar buldum. “Kayıp Eşya” diye bir ilan sitesi gibi görünüyor, ama sattıkları insanların kayıtları. Doğum, borç, sağlık, ne ararsan.\n\nSiteyi işletenin günlük satış listesi var. Çarşı baskınının olduğu günün listesini bana getir. Kırk dükkânın kaydını o gün kimin aldığını bilmek istiyorum.',
      'I found a market. It looks like a classifieds site called “Lost Property”, but what they sell is people’s records. Births, debts, health, anything you like.\n\nThe operator keeps a daily sales list. Bring me the list from the day of the market raid. I want to know who bought the records of forty shops that day.',
    ],
    done: ['Alıcının adı yok, yalnızca bir numara var: 07.', 'The buyer has no name, only a number: 07.'],
    wrong: ['İndi ama kırk dükkân bu listede yok. Baskının hangi gün olduğunu bul.', 'Downloaded, but the forty shops are not on this list. Find out which day the raid was.'],
    files: [
      ['sohbet.txt', 0.1, ['satıcı: kırk dükkân paketi hazır\nalıcı: baskın salı sabahı, ben bir gün önce isterim\nsatıcı: anlaştık', 'seller: the forty-shop bundle is ready\nbuyer: the raid is Tuesday morning, I want it the day before\nseller: deal']],
      ['satis-pazar.csv', 28, ['3 sağlık kaydı\n1 tapu', '3 health records\n1 property deed']],
      ['satis-pazartesi.csv', 28, ['40 ruhsat kaydı, paket   alıcı: 07', '40 licence records, bundle   buyer: 07']],
      ['satis-sali.csv', 28, ['satış yok, site kapalı', 'no sales, site closed']],
      ['satis-carsamba.csv', 28, ['12 diploma', '12 diplomas']],
    ],
    goal: 'satis-pazartesi.csv', clue: 'sohbet.txt',
  }),
  job({
    id: 'avukat', chapter: 3, host: 'sezer-hukuk', address: '192.0.2.150', at: [82, 36], layers: [2, 2, 2, 2], alarm: 30,
    from: ['Tarık Sezer, avukat', 'Tarık Sezer, lawyer'],
    subject: ['Kendi dosyamı açamıyorum', 'I can’t open my own case file'],
    body: [
      'Çarşı esnafını savunuyorum. Büromun dosyaları dün gece kilitlendi, parola değişmiş. Duruşma yarın ve elimde hiçbir şey yok.\n\nDosyalar şifreli, bu yüzden Çözücü gerekecek. Bana bütün arşivi değil, yalnızca esnafın dava dosyasını getir. Diğer müvekkillerimin sırları orada kalsın.',
      'I am defending the market shopkeepers. My office files were locked last night and the password was changed. The hearing is tomorrow and I have nothing.\n\nThe files are encrypted, so you will need Decoder. Don’t bring me the whole archive, only the shopkeepers’ case file. My other clients’ secrets should stay where they are.',
    ],
    done: ['Tarık Bey dosyayla duruşmaya girdi. Karar ertelendi, bu da bir şeydir.', 'Tarık went into court with the file. The ruling was postponed, and that is something.'],
    wrong: ['İndi ama bu başka bir müvekkilin dosyası. Dava numarasını duruşma listesinden bul.', 'Downloaded, but this belongs to another client. Find the case number on the hearing list.'],
    files: [
      ['durusmalar.txt', 0.1, ['yarın 09:30  dava 5521  miras\nyarın 11:00  dava 5530  Çarşı esnafı\nyarın 14:00  dava 5534  boşanma', 'tomorrow 09:30  case 5521  inheritance\ntomorrow 11:00  case 5530  Market shopkeepers\ntomorrow 14:00  case 5534  divorce']],
      ['dava-5521.zip', 30, ['Gizli: miras', 'Confidential: inheritance']],
      ['dava-5530.zip', 30, ['Çarşı esnafı, 40 imza\nek: kepenk kaydı, tutanak B4', 'Market shopkeepers, 40 signatures\nattached: shutter log, sheet B4']],
      ['dava-5534.zip', 30, ['Gizli: boşanma', 'Confidential: divorce']],
      ['fidye.txt', 0.1, ['Duruşmaya gitme. Dosyaların o zaman açılır.', 'Do not go to the hearing. Then your files will open.']],
    ],
    goal: 'dava-5530.zip', clue: 'durusmalar.txt',
    choice: {
      q: ['Dosyaları kilitleyen tehdidin kopyası da sende. Ne yaparsın?', 'You also have a copy of the threat that locked the files. What do you do?'],
      options: [
        { id: 'yayinla', faction: 'sessizhat', text: ['Tehdidi adsız olarak yayınla', 'Publish the threat anonymously'], after: ['Bir saat sonra silindi. Ama biri kopyasını almış: “Bizimle konuş.”', 'It was taken down an hour later. But someone had kept a copy: “Talk to us.”'] },
        { id: 'takas', faction: 'golgepazar', text: ['Kilitleyen kişiyle pazarlık yap', 'Make a deal with whoever locked them'], after: ['Pazarlık kısa sürdü. Karşı taraf seni işe almak istedi.', 'The talk was short. The other side offered you a job.'] },
      ],
    },
  }),
  job({
    id: 'nufus', chapter: 3, host: 'nufus-kopyasi', address: '203.0.113.61', at: [72, 22], layers: [3, 2, 3, 2], edr: 6, alarm: 30,
    from: ['Pınar Ay', 'Pınar Ay'],
    subject: ['Komşum hiç doğmamış', 'My neighbour was never born'],
    body: [
      'Karşı dairemde bir aile vardı, Defter’e göre daire dokuz yıldır boş. Kapıda hâlâ ayakkabıları duruyor.\n\nPazarda nüfus kütüğünün bir kopyası dolaşıyor. Bizim sokağın sayfasını bul. Sokağın adı Kırlangıç, ama kütükte sokaklar numarayla yazılıyor.',
      'There was a family across the hall from me. The Ledger says the flat has been empty for nine years. Their shoes are still by the door.\n\nA copy of the population register is going around on the market. Find the page for our street. It is called Swallow Street (Kırlangıç), but the register uses numbers for streets.',
    ],
    done: ['Sayfada aile duruyor. Yanında iki harf: “UY”. Kimse ne demek olduğunu bilmiyor.', 'The family is on the page. Next to them are two letters: “UY”. Nobody knows what they mean.'],
    wrong: ['İndi ama bu Kırlangıç Sokak değil. Numarayı dizinden bul.', 'Downloaded, but this is not Kırlangıç Street. Look up the number in the index.'],
    files: [
      ['sokaklar.txt', 0.1, ['109  Martı\n110  Yelken\n111  Kırlangıç\n112  Fener', '109  Martı\n110  Yelken\n111  Kırlangıç\n112  Fener']],
      ['kutuk-109.db', 32, ['12 hane, hepsi dolu', '12 households, all occupied']],
      ['kutuk-110.db', 32, ['9 hane, 1 boş', '9 households, 1 empty']],
      ['kutuk-111.db', 32, ['8 hane\nno 4: 3 kişi, durum: UY', '8 households\nno. 4: 3 people, status: UY']],
      ['kutuk-112.db', 32, ['15 hane, hepsi dolu', '15 households, all occupied']],
    ],
    goal: 'kutuk-111.db', clue: 'sokaklar.txt',
  }),
  job({
    id: 'muzayede', chapter: 3, host: 'gece-muzayedesi', address: '198.51.100.88', at: [56, 90], layers: [3, 3, 2, 3], alarm: 30, waf: 'hex',
    from: ['Elif Sönmez', 'Elif Sönmez'],
    subject: ['Kapıda bir WAF var', 'There is a WAF at the door'],
    body: [
      'Pazarın asıl malları bir müzayedede satılıyor. Önünde bir WAF duruyor: tanıdığı biçimde gelen her denemeyi durduruyor. Tarayınca hangi biçimleri tanıdığını görürsün. Çevirici’yi yaz ve onun tanımadığını seç.\n\nMüzayede listesinde “UY” işaretli bir parça olmalı. Hangi oturumda satıldığını bul ve o oturumun kaydını getir.',
      'The market’s real goods go through an auction. There is a WAF in front of it: it stops any attempt that arrives in a format it knows. A scan shows you which formats those are. Write Encoder and pick the one it does not know.\n\nThere should be a lot marked “UY” in the catalogue. Find which session it sold in and bring me that session’s record.',
    ],
    done: ['Kayıtta açıklama da var. UY: uydurma. Defter’in kendi işareti.', 'The record explains it. UY stands for “uydurma”: made up. It is the Ledger’s own mark.'],
    wrong: ['İndi ama UY işaretli parça bu oturumda satılmamış. Kataloğa bak.', 'Downloaded, but the lot marked UY did not sell in this session. Check the catalogue.'],
    files: [
      ['katalog.txt', 0.1, ['parça 11  tapu destesi         oturum 1\nparça 24  sağlık kayıtları     oturum 2\nparça 37  “UY” listesi, 1 sayfa  oturum 3\nparça 40  eski harita          oturum 4', 'lot 11  stack of deeds       session 1\nlot 24  health records       session 2\nlot 37  “UY” list, 1 page    session 3\nlot 40  old map              session 4']],
      ['oturum-1.rec', 30, ['parça 11: satıldı', 'lot 11: sold']],
      ['oturum-2.rec', 30, ['parça 24: satıldı', 'lot 24: sold']],
      ['oturum-3.rec', 30, ['parça 37: geri çekildi\naçıklama: UY = uydurma. Asıl kaydı kurtarılamayan, yerine tahmin yazılan kişi.', 'lot 37: withdrawn\nnote: UY = uydurma, made up. A person whose real record was never recovered and was replaced by a guess.']],
      ['oturum-4.rec', 30, ['parça 40: alıcı yok', 'lot 40: no buyer']],
    ],
    goal: 'oturum-3.rec', clue: 'katalog.txt',
    choice: {
      q: ['Defter’de uydurma kayıtlar olduğunu artık biliyorsun. Kime söylersin?', 'You now know the Ledger contains made-up records. Who do you tell?'],
      options: [
        { id: 'halk', faction: 'sessizhat', text: ['Herkese: listeyi sızdır', 'Everyone: leak the list'], after: ['Liste duvarlara asıldı. Sabaha kazınmıştı.', 'The list went up on walls. By morning it had been scraped off.'] },
        { id: 'aileler', faction: 'acikkapi', text: ['Yalnızca listedeki ailelere', 'Only the families on it'], after: ['Üç aile aradı. Biri yalnızca ağladı.', 'Three families called. One of them only cried.'] },
      ],
    },
  }),
  job({
    id: 'alici', chapter: 3, host: 'liman-nakit', address: '192.0.2.201', at: [88, 60], layers: [3, 3, 3, 3], edr: 6, alarm: 30, trap: 'komisyon-listesi.xls',
    from: ['Cem Aras', 'Cem Aras'],
    subject: ['Parayı taşıyan bendim', 'I was the one carrying the money'],
    body: [
      'Sana söylemem gereken bir şey var. Pazarın parasını ben taşımışım, bilmeden. Kasaların üstünde “kırtasiye” yazıyordu.\n\nHer ayın son teslimatını aynı yere bıraktım. Tahsilat bürosunun defterinde o adres vardır. Aralık ayının makbuzunu bul. Kime para gittiğini öğrenirsek kimin sattığını da öğreniriz.',
      'There is something I have to tell you. I was carrying the market’s money without knowing it. The boxes said “stationery”.\n\nI dropped the last delivery of each month at the same place. The collection office will have that address in its book. Find the receipt for December. If we know who gets paid, we know who is selling.',
    ],
    done: ['Adres: Mizan Kulesi, bodrum kat. Mizan, kendi kayıtlarını satıyor.', 'The address: Mizan Tower, basement. Mizan is selling its own records.'],
    wrong: ['İndi ama bu Aralık teslimatının makbuzu değil. Cem’in plakasıyla eşleştir.', 'Downloaded, but this is not the December receipt. Match it with Cem’s plate.'],
    files: [
      ['seferler.txt', 0.1, ['30 Eki  KF 431  makbuz 71\n29 Kas  KF 118  makbuz 78\n29 Kas  KF 431  makbuz 79\n27 Ara  KF 431  makbuz 86', '30 Oct  KF 431  receipt 71\n29 Nov  KF 118  receipt 78\n29 Nov  KF 431  receipt 79\n27 Dec  KF 431  receipt 86']],
      ['hatirlatma.txt', 0.1, ['Komisyon listesi diye bir dosyamız yok. Gören olursa dokunmasın.', 'We do not have a file called commission list. If you see one, leave it alone.']],
      ['makbuz-71.pdf', 32, ['teslim: rıhtım 4', 'delivered: quay 4']],
      ['makbuz-78.pdf', 32, ['teslim: hal, 2. kapı', 'delivered: wholesale market, gate 2']],
      ['makbuz-79.pdf', 32, ['teslim: rıhtım 4', 'delivered: quay 4']],
      ['makbuz-86.pdf', 32, ['teslim: Mizan Kulesi, bodrum kat\nimza: okunmuyor', 'delivered: Mizan Tower, basement\nsigned: illegible']],
    ],
    goal: 'makbuz-86.pdf', clue: 'seferler.txt',
  }),
  job({
    id: 'muhbir', chapter: 3, host: 'dolunay-pansiyon', address: '203.0.113.144', at: [64, 74], layers: [3, 3, 3, 3], edr: 6, alarm: 28, waf: 'parcali',
    from: ['Aylin Taş, eski Mizan çalışanı', 'Aylin Taş, former Mizan employee'],
    subject: ['Tahmin ekibindeydim', 'I was on the guessing team'],
    body: [
      'Kesinti’nin son günlerinde Mizan’da işe başladım. Görevimiz boş kayıtları “tamamlamaktı”. Birine doğum yeri, birine borç, birine çocuk yazdık. Sonra ayrıldım, sonra ben de değiştim.\n\nBir pansiyonda sahte adla kalıyorum. İfademi oda bilgisayarına sakladım. Hangi odada olduğumu yazamam. Kahvaltı listesine bak: süt içmeyen tek kişi benim.',
      'I started at Mizan in the last days of the Outage. Our job was to “complete” the empty records. We gave one person a birthplace, another a debt, another a child. Then I left, and then I was changed too.\n\nI’m staying at a guest house under a false name. I saved my statement on the room computer. I can’t write down which room. Check the breakfast list: I’m the only one who doesn’t take milk.',
    ],
    done: ['Aylin’in ifadesi sende. Sabah odası boştu, kendi isteğiyle umarım.', 'You have Aylin’s statement. Her room was empty in the morning. By choice, I hope.'],
    wrong: ['İndi ama bu Aylin’in odası değil. Kahvaltı listesine yeniden bak.', 'Downloaded, but this is not Aylin’s room. Look at the breakfast list again.'],
    files: [
      ['kahvalti.txt', 0.1, ['oda 2: çay, süt, yumurta\noda 5: kahve, süt\noda 6: çay, peynir, sütsüz\noda 9: süt, bal', 'room 2: tea, milk, eggs\nroom 5: coffee, milk\nroom 6: tea, cheese, no milk\nroom 9: milk, honey']],
      ['oda-2.txt', 28, ['Tatil fotoğrafları.', 'Holiday photos.']],
      ['oda-5.txt', 28, ['Bitmemiş bir roman.', 'An unfinished novel.']],
      ['oda-6.txt', 28, ['İFADE. Kayıtların yüzde altmışı hiç kurtarılmadı. Tahminleri biz yazdık, listeyi de sakladık. Asıl liste: bozulmamış tek kopya. Yerini yalnızca Bekçi bilir.', 'STATEMENT. Sixty per cent of the records were never recovered. We wrote the guesses, and we kept the list. The real list is the only clean copy. Only the Keeper knows where it is.']],
      ['oda-9.txt', 28, ['Arı bakımı notları.', 'Notes on keeping bees.']],
    ],
    goal: 'oda-6.txt', clue: 'kahvalti.txt',
    choice: {
      q: ['Aylin’in ifadesi Mizan’ı sarsabilir, ama Aylin’i de ele verir. Ne yaparsın?', 'Aylin’s statement could shake Mizan, but it would also expose her. What do you do?'],
      options: [
        { id: 'ses', faction: 'sessizhat', text: ['Adını silip yayınla', 'Remove her name and publish it'], after: ['Üç kelime şehirde dolaşmaya başladı: “tahminleri biz yazdık”.', 'Five words began to travel through the city: “we were the ones guessing”.'] },
        { id: 'sakla', faction: 'acikkapi', text: ['Sakla, Aylin’i güvenli bir yere götür', 'Keep it and get Aylin somewhere safe'], after: ['Aylin’den tek kelimelik bir mesaj geldi: “Deniz kenarı.”', 'Aylin sent a two-word message: “By the sea.”'] },
      ],
    },
  }),
  job({
    id: 'denizkayit', chapter: 3, host: 'bodrum-satis', address: '198.51.100.7', at: [84, 74], layers: [3, 3, 3, 3], edr: 6, alarm: 28, trap: 'deniz-kaydi-tam.zip', waf: 'base64',
    from: ['Bilinmeyen satıcı', 'Unknown seller'],
    subject: ['Satılık: hiç yaşamamış biri', 'For sale: someone who never lived'],
    body: [
      'Sorup duruyormuşsun. Elimde Deniz diye birinin silinmeden önceki son kaydı var. Fiyatı ödeyemeyeceğini biliyorum.\n\nYine de bakmak istersen, malı bodrumda tutuyorum. İpucu bedava: silinen kişiler silindikleri geceye göre dizilir ve Deniz, şehrin ışıkları geri geldiği gece silindi.\n\nAdı fazla açık yazılmış dosyaya kanma. Onu senin gibiler için koydum.',
      'I hear you keep asking. I have the last record of someone called Deniz, from before the deletion. I know you can’t afford it.\n\nBut if you want a look, I keep the goods in the basement. One free tip: deleted people are filed by the night they were deleted, and Deniz went the night the city’s lights came back.\n\nDon’t fall for the file with the obvious name. I put it there for people like you.',
    ],
    done: ['Deniz’in kaydı sende. Bir doğum yeri, bir adres ve bir kardeş: sen.', 'You have Deniz’s record. A birthplace, an address and one sibling: you.'],
    wrong: ['İndi ama Deniz o gece silinmedi. Işıklar Kesinti’nin kaçıncı gününde geri gelmişti?', 'Downloaded, but Deniz was not deleted that night. On which day of the Outage did the lights come back?'],
    files: [
      ['raf.txt', 0.1, ['silinen-09  Kesinti, 9. gece\nsilinen-10  Kesinti, 10. gece\nsilinen-11  Kesinti, 11. gece (son)\nsilinen-12  Kesinti’den sonra', 'silinen-09  Outage, night 9\nsilinen-10  Outage, night 10\nsilinen-11  Outage, night 11 (the last)\nsilinen-12  after the Outage']],
      ['silinen-09.rec', 36, ['4 kişi', '4 people']],
      ['silinen-10.rec', 36, ['11 kişi', '11 people']],
      ['silinen-11.rec', 36, ['1 kişi\nad: Deniz\nmeslek: ağ teknisyeni, çekirdek\nkardeş: 1, kaydı doğrulanmadı\nsilme emri: kurumsal ağ, 4. kat', '1 person\nname: Deniz\nwork: network technician, core\nsiblings: 1, record not verified\ndeletion order: corporate network, 4th floor']],
      ['silinen-12.rec', 36, ['203 kişi', '203 people']],
    ],
    goal: 'silinen-11.rec', clue: 'raf.txt', video: 'satilik',
  }),
];
