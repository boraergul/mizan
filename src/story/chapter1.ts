import { job } from './job';

/** 1. bölüm, İlk Bağlantı: Deniz'in aracı çalışıyor ve içinde Deniz'in imzası var. */
export const chapter1 = [
  job({
    id: 'kirtasiye', chapter: 1, host: 'liman-kirtasiye', address: '203.0.113.24', at: [78, 62], limit: 35, layers: [1, 1],
    from: ['Nermin Aksoy, Liman Kırtasiye', 'Nermin Aksoy, Harbour Stationery'],
    subject: ['Borç defterim değişmiş', 'My credit book has changed'],
    body: [
      'Geçen hafta Defter dükkânımın kaydını değiştirdi. Müşterilerimin bana olan bütün borcu bir gecede silindi. Şimdi kendi bilgisayarıma bile giremiyorum.\n\nBana değişiklikten önceki son yedeği getir. Hangi gün olduğunu notlarıma yazmıştım.',
      'Last week the Ledger changed my shop’s record. Everything my customers owe me was wiped in one night. Now I can’t even get into my own computer.\n\nBring me the last backup from before the change. I wrote down which day it was in my notes.',
    ],
    done: ['Yakalanmadan çıktın. Nermin Aksoy ödemeyi gönderdi.', 'You got out clean. Nermin Aksoy has sent the payment.'],
    wrong: ['İndi ama değişiklikten önceki son yedek bu değil. Notlardaki güne bak.', 'Downloaded, but this is not the last backup from before the change. Check the day in the notes.'],
    files: [
      ['notlar.txt', 0.1, ['12 Kasım. Toptancı aradı, kalemlere yine zam gelmiş.\n13 Kasım. Kapanışta borç listesine baktım, her şey yerindeydi.\n14 Kasım. Sabah açtım, bütün borçlar sıfır. Gece bir şey olmuş.', '12 November. The wholesaler called, pens are going up again.\n13 November. Checked the credit list at closing, everything was there.\n14 November. Opened up this morning, every debt is zero. Something happened overnight.']],
      ['kasa.log', 0.1, ['12 Kas 21:38  yedek alındı\n13 Kas 21:40  yedek alındı\n14 Kas 03:12  Defter eşitleme: 212 kayıt değişti\n14 Kas 03:15  yedek alındı', '12 Nov 21:38  backup made\n13 Nov 21:40  backup made\n14 Nov 03:12  Ledger sync: 212 records changed\n14 Nov 03:15  backup made']],
      ['yedek-12-kasim.csv', 10, ['tarih: 12 Kas 21:38\nkayıt: 209\ntoplam borç: 18.420', 'date: 12 Nov 21:38\nrecords: 209\ntotal owed: 18,420']],
      ['yedek-13-kasim.csv', 10, ['tarih: 13 Kas 21:40\nkayıt: 212\ntoplam borç: 18.965\nson satır: D., bir kalem', 'date: 13 Nov 21:40\nrecords: 212\ntotal owed: 18,965\nlast row: D., one pen']],
      ['yedek-14-kasim.csv', 10, ['tarih: 14 Kas 03:15\nkayıt: 212\ntoplam borç: 0', 'date: 14 Nov 03:15\nrecords: 212\ntotal owed: 0']],
    ],
    goal: 'yedek-13-kasim.csv', clue: 'notlar.txt', video: 'songece',
  }),
  job({
    id: 'okul', chapter: 1, host: 'korfez-lisesi', address: '203.0.113.31', at: [82, 50], limit: 45, layers: [1, 1],
    from: ['Seda Koç', 'Seda Koç'],
    subject: ['Hiç mezun olmamışım', 'I never graduated, apparently'],
    body: [
      'Nermin Abla’dan aldım adresini. İşe başlayacaktım, Defter diplomamı bulamadı. Altı yıl önce Körfez Lisesi’nden mezun oldum, sınıf arkadaşlarım şahit.\n\nOkulun kendi arşivinde mezuniyet listem durur. Numaram 318. Hangi şubede okuduğumu okul numarasından bulursun, ben artık kendi hafızama da güvenemiyorum.',
      'Nermin gave me your address. I was about to start a job, but the Ledger could not find my diploma. I graduated from Körfez High six years ago. My classmates were there.\n\nThe school’s own archive still has the graduation list. My number is 318. You can work out my class from it. I don’t trust my own memory any more.',
    ],
    done: ['Seda ödemeyi gönderdi. Not düşmüş: “Demek ki deli değilmişim.”', 'Seda has sent the payment, with a note: “So I’m not crazy.”'],
    wrong: ['İndi ama 318 numara bu listede yok. Şubelerin numara aralıklarına bak.', 'Downloaded, but number 318 is not on this list. Check which numbers each class covers.'],
    files: [
      ['subeler.txt', 0.1, ['Mezuniyet yılı şubeleri\n12-A  101-180\n12-B  181-260\n12-C  261-340\n12-D  341-410', 'Graduating classes\n12-A  101-180\n12-B  181-260\n12-C  261-340\n12-D  341-410']],
      ['duyuru.txt', 0.1, ['Defter ile uyuşmayan diplomalar geçersiz sayılır. Okulumuzun kâğıt arşivi bu yıl geri dönüşüme verilecektir.', 'Diplomas that disagree with the Ledger are void. The school’s paper archive will be recycled this year.']],
      ['mezun-12a.csv', 10, ['102 Ebru Sun\n140 Halil Tan\n177 Gizem Kara', '102 Ebru Sun\n140 Halil Tan\n177 Gizem Kara']],
      ['mezun-12b.csv', 10, ['190 Onur Bulut\n222 Bahar Ak\n259 Rıza Demir', '190 Onur Bulut\n222 Bahar Ak\n259 Rıza Demir']],
      ['mezun-12c.csv', 10, ['266 Tolga Sarı\n318 Seda Koç\n333 (adı okunmuyor)', '266 Tolga Sarı\n318 Seda Koç\n333 (name illegible)']],
      ['mezun-12d.csv', 10, ['350 Selin Ata\n381 Murat Kaya', '350 Selin Ata\n381 Murat Kaya']],
    ],
    goal: 'mezun-12c.csv', clue: 'subeler.txt',
  }),
  job({
    id: 'ambar', chapter: 1, host: 'kiyi-ambari', address: '198.51.100.41', at: [84, 58], limit: 62, layers: [1, 2, 1],
    from: ['Sami Tekin, Kıyı Ambarı', 'Sami Tekin, Shore Warehouse'],
    subject: ['Üç gece çalışmamışım', 'They say I missed three nights'],
    body: [
      'Nermin Abla numaranı verdi. Kıyı Ambarı’nda gece bekçisiyim. Defter’e göre geçen hafta üç gece işe gelmemişim. Maaşımı kestiler.\n\nKapı kayıtları doğruyu söyler. Kartımı okuttuğum kapının kaydını bana getir. Dikkat et, orada her girişi yazan bir kayıt sistemi de var.',
      'Nermin gave me your number. I’m the night guard at Shore Warehouse. The Ledger says I missed three nights last week. They docked my pay.\n\nThe door logs tell the truth. Bring me the log of the door where I swiped my card. Careful, there is also a logging system that writes down every entry.',
    ],
    done: ['Yakalanmadan çıktın. Sami Tekin ödemeyi gönderdi.', 'You got out clean. Sami Tekin has sent the payment.'],
    wrong: ['İndi ama içinde Sami’nin kartı yok. Gece vardiyası hangi kapıdan giriyor?', 'Downloaded, but Sami’s card is not in it. Which door does the night shift use?'],
    files: [
      ['personel.txt', 0.1, ['kart   ad             vardiya\n0398   Hale Eren      gündüz\n0417   Sami Tekin     gece\n0422   Orhan Bulut    gündüz\n0431   Cem Aras       kamyon', 'card   name           shift\n0398   Hale Eren      day\n0417   Sami Tekin     night\n0422   Orhan Bulut    day\n0431   Cem Aras       truck']],
      ['sef-notu.txt', 0.1, ['A kapısı gündüz personeline açık.\nGece vardiyası kış boyunca yalnızca B kapısını kullanacak.\nC kapısı kamyonlar için.\n\nNot: Defter, gece girişlerini saymıyor. Merkeze yazdım, “Defter yanılmaz” dediler.', 'Door A is open to day staff.\nThe night shift will use only door B all winter.\nDoor C is for trucks.\n\nNote: the Ledger is not counting night entries. I wrote to head office. They said “the Ledger is never wrong”.']],
      ['kapi-a.log', 18, ['18 Kas 08:02  kart 0398\n18 Kas 08:05  kart 0422\n19 Kas 08:01  kart 0398', '18 Nov 08:02  card 0398\n18 Nov 08:05  card 0422\n19 Nov 08:01  card 0398']],
      ['kapi-b.log', 18, ['18 Kas 22:58  kart 0417\n19 Kas 22:55  kart 0417\n20 Kas 22:59  kart 0417', '18 Nov 22:58  card 0417\n19 Nov 22:55  card 0417\n20 Nov 22:59  card 0417']],
      ['kapi-c.log', 18, ['18 Kas 05:40  kart 0431\n20 Kas 05:44  kart 0431', '18 Nov 05:40  card 0431\n20 Nov 05:44  card 0431']],
    ],
    goal: 'kapi-b.log', clue: 'sef-notu.txt',
    choice: {
      q: ['Ambarın kayıt sisteminde herkesin kullanabileceği bir açık buldun. Ne yaparsın?', 'You found a flaw in the warehouse logging system that anyone could use. What do you do?'],
      options: [
        { id: 'bildir', faction: 'acikkapi', text: ['Açığı ambara bildir', 'Report the flaw to the warehouse'], after: ['Ertesi gün açık kapandı. Tanımadığın bir adres “temiz iş” diye yazdı.', 'The flaw was closed the next day. An address you don’t know wrote: “clean work”.'] },
        { id: 'sat', faction: 'golgepazar', text: ['Açığı merak eden birine sat', 'Sell it to someone curious'], after: ['Bir saat içinde alıcı çıktı. “Elinde başka ne var?” diye sordu.', 'A buyer turned up within the hour and asked: “What else have you got?”'] },
      ],
    },
  }),
  job({
    id: 'klinik', chapter: 1, host: 'sahil-klinigi', address: '192.0.2.18', at: [74, 34], limit: 62, layers: [1, 1, 2],
    from: ['Derya Aslan', 'Derya Aslan'],
    subject: ['Kan grubum değişmiş', 'My blood type has changed'],
    body: [
      'Ameliyatım cuma günü. Hemşire dosyama baktı, “kan grubunuz B” dedi. Ben kırk yıldır sıfır grubuyum. Defter öyle diyor diye bana yanlış kan verecekler.\n\nKliniğin laboratuvarı kendi sonucunu saklar. Benim örneğimin çıktısını bul. Sisteme sonradan yazılanı değil, laboratuvarda ölçüleni istiyorum.',
      'My surgery is on Friday. The nurse looked at my file and said “you are type B”. I have been type O for forty years. They will give me the wrong blood because the Ledger says so.\n\nThe clinic lab keeps its own results. Find the printout for my sample. I want what the lab measured, not what was typed in later.',
    ],
    done: ['Derya Hanım’ın ameliyatı doğru kanla yapılacak. Ödeme geldi.', 'Derya’s surgery will go ahead with the right blood. The payment is in.'],
    wrong: ['İndi ama bu Derya Aslan’ın laboratuvar sonucu değil. Örnek numarasını kabul defterinden bul.', 'Downloaded, but this is not Derya Aslan’s lab result. Find the sample number in the intake book.'],
    files: [
      ['kabul.txt', 0.1, ['örnek   hasta          gün\n2207    Kemal Uçar     3 Aralık\n2214    Derya Aslan    3 Aralık\n2215    Derya Arslan   4 Aralık', 'sample  patient        day\n2207    Kemal Uçar     3 December\n2214    Derya Aslan    3 December\n2215    Derya Arslan   4 December']],
      ['uyari-notu.txt', 0.1, ['Dikkat: Derya Aslan ve Derya Arslan iki ayrı hastadır. Defter ikisini tek kişi sayıyor, düzeltme talebimiz reddedildi.', 'Attention: Derya Aslan and Derya Arslan are two different patients. The Ledger counts them as one person. Our correction request was refused.']],
      ['sonuc-2207.pdf', 14, ['örnek 2207\ngrup: A pozitif', 'sample 2207\ntype: A positive']],
      ['sonuc-2214.pdf', 14, ['örnek 2214\ngrup: 0 pozitif\ncihaz çıktısı, elle değiştirilmedi', 'sample 2214\ntype: O positive\nmachine printout, not edited']],
      ['sonuc-2215.pdf', 14, ['örnek 2215\ngrup: B pozitif', 'sample 2215\ntype: B positive']],
      ['defter-kopyasi.pdf', 14, ['Derya Aslan\ngrup: B pozitif\nkaynak: Defter eşitlemesi, 5 Aralık 03:12', 'Derya Aslan\ntype: B positive\nsource: Ledger sync, 5 December 03:12']],
    ],
    goal: 'sonuc-2214.pdf', clue: 'kabul.txt',
  }),
  job({
    id: 'merkez', chapter: 1, host: 'eski-ag-merkezi', address: '203.0.113.9', at: [68, 58], limit: 66, layers: [1, 2, 2],
    from: ['Cihazdan, zamanlanmış not', 'From the device, scheduled note'],
    subject: ['Dört kapı açıldıysa', 'If four doors have opened'],
    body: [
      'Bu not, araç dördüncü kez başarıyla çalışınca gösterilmek üzere yazıldı.\n\nEski ağ merkezinin arşivi hâlâ ayakta. Kesinti’nin son gününün günlüğünü oku. Kaç gün sürdüğünü herkes bilir, ama son günü kimin tuttuğunu kimse sormaz.\n\nBunu okuyan sen değilsen dosyayı geri koy ve unut.\n\nD.',
      'This note was written to appear once the tool had worked four times.\n\nThe old network centre’s archive is still up. Read the log for the last day of the Outage. Everyone knows how many days it lasted, but nobody asks who kept the last one.\n\nIf you are not the one I wrote this for, put the file back and forget it.\n\nD.',
    ],
    done: ['Günlük sende. Altındaki imza, elindeki aracın içindeki imzayla aynı.', 'You have the log. The signature at the bottom matches the one inside your tool.'],
    wrong: ['İndi ama Kesinti’nin son günü bu değil. Kesinti kaç gün sürmüştü?', 'Downloaded, but this is not the last day of the Outage. How many days did it last?'],
    files: [
      ['anma.txt', 0.1, ['Dokuz yıl önce on bir gün karanlıkta kaldık. Mizan bizi geri getirdi.\nBu levha, Uzun Kesinti’nin dokuzuncu yılı için asılmıştır.', 'Nine years ago we spent eleven days in the dark. Mizan brought us back.\nThis plaque marks the ninth year since the Long Outage.']],
      ['vardiya.txt', 0.1, ['Kesinti vardiyası\ndoğu hattı: (senin adın)\nçekirdek: ........\n\nBir ad kazınmış. Kâğıtta izi duruyor, dosyada yok.', 'Outage shift\neast line: (your name)\ncore: ........\n\nOne name has been scratched out. The paper still shows the mark. The file does not.']],
      ['gunluk-01.log', 14, ['1. gün. Işıklar gitti. Yarına düzelir diyorlar.', 'Day 1. The lights went out. They say it will be fixed tomorrow.']],
      ['gunluk-07.log', 14, ['7. gün. Yedeklerin yarısı boş çıktı. Kimseye söylemedik.', 'Day 7. Half the backups turned out to be empty. We told nobody.']],
      ['gunluk-10.log', 14, ['10. gün. Mizan’ın adamları geldi. Kayıtları “tamamlayacaklarını” söylediler.', 'Day 10. Mizan’s people arrived. They said they would “complete” the records.']],
      ['gunluk-11.log', 14, ['11. gün. Şehir geri geldi. Boş olan kayıtlar da geri geldi, dolu olarak.\nBunu ben yapmadım. Sen doğu hattındaydın, görmedin.\n\n— D.', 'Day 11. The city came back. The empty records came back too, full.\nI did not do this. You were on the east line. You did not see it.\n\n— D.']],
    ],
    goal: 'gunluk-11.log', clue: 'anma.txt', video: 'imza',
  }),
];
