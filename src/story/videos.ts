import type { L } from './job';

/**
 * Videoların altyazıları ve ekrandaki yazıları. Görüntü iki dilde ortaktır; yazılar üstüne çizilir,
 * konuşmalar `voice` ile ayrı ses dosyasından gelir. Süreler `tools/video` içindeki kurguyla aynıdır.
 */
export type Speaker = 'deniz' | 'mizan' | 'baskan';
export type Cue = {
  from: number;
  to: number;
  /** `title`: ortada büyük yazı. `say`: altyazılı konuşma. `screen`: bir ekranda beliren metin. */
  kind: 'title' | 'say' | 'screen';
  text: L;
  who?: Speaker;
  voice?: string;
  cold?: boolean;
};
export type Video = { id: string; seconds: number; title: L; cues: readonly Cue[] };

export const videos: readonly Video[] = [
  {
    id: 'acilis', seconds: 75, title: ['Uzun Kesinti', 'The Long Outage'],
    cues: [
      { from: 1.5, to: 6, kind: 'title', text: ['Dokuz yıl önce', 'Nine years ago'] },
      { from: 11, to: 14, kind: 'title', text: ['1. gün', 'Day 1'] },
      { from: 14.3, to: 16.5, kind: 'title', text: ['7. gün', 'Day 7'] },
      { from: 16.8, to: 19, kind: 'title', text: ['11. gün', 'Day 11'] },
      { from: 19.5, to: 24.5, kind: 'say', who: 'deniz', voice: 'acilis-1', text: ['Sen doğu hattına bak. Ben çekirdeğe iniyorum.', 'You take the east line. I’m going down to the core.'] },
      { from: 28, to: 33.5, kind: 'say', who: 'deniz', voice: 'acilis-2', text: ['Bir şey buldum. Kimseye söyleme.', 'I found something. Don’t tell anyone.'] },
      { from: 41, to: 50, kind: 'say', who: 'mizan', voice: 'acilis-3', cold: true, text: ['Düzen geri döndü. Defter sizi hatırlar.', 'Order has returned. The Ledger remembers you.'] },
      { from: 52.5, to: 55, kind: 'title', text: ['Bugün', 'Today'] },
      { from: 56, to: 64.5, kind: 'screen', cold: true, text: ['DEFTER > ara: Deniz\n\nBöyle bir kişi yaşamadı.', 'LEDGER > search: Deniz\n\nNo such person has ever lived.'] },
      { from: 68.5, to: 74.5, kind: 'screen', text: ['cihaz açılıyor…\nson kullanıcı: D.\nyeni kullanıcı: _', 'device starting…\nlast user: D.\nnew user: _'] },
    ],
  },
  {
    id: 'songece', seconds: 34, title: ['Son gece', 'The last night'],
    cues: [
      { from: 1, to: 4.2, kind: 'title', text: ['Dokuz yıl önce, on birinci gece', 'Nine years ago, the eleventh night'] },
      { from: 4.8, to: 11, kind: 'say', who: 'deniz', voice: 'gece-1', text: ['Doğu hattı, orada mısın? Kutuda üç bisküvi kalmış. İkisi benim.', 'East line, are you there? There are three biscuits left. Two of them are mine.'] },
      { from: 13, to: 19.5, kind: 'say', who: 'deniz', voice: 'gece-2', text: ['Beni merak etme. Işıklar gelince çayı ben koyarım.', 'Don’t worry about me. When the lights come back, I’ll make the tea.'] },
      { from: 21.5, to: 25.5, kind: 'say', who: 'deniz', voice: 'gece-3', text: ['Az kaldı. Telsizi sakın kapatma.', 'Nearly there. Whatever you do, keep your radio on.'] },
      { from: 28.5, to: 33.5, kind: 'title', text: ['Işıklar geldi. Telsiz sustu.', 'The lights came back. The radio went quiet.'] },
    ],
  },
  {
    id: 'imza', seconds: 25, title: ['İmza', 'The signature'],
    cues: [
      { from: 1.5, to: 8, kind: 'title', text: ['Aracın içinde bir satır daha var', 'There is one more line inside the tool'] },
      { from: 11, to: 24, kind: 'screen', text: ['// bunu bulduysan araç çalışıyor demektir.\n// doğu hattı nasıldı?\n//\n// — D.', '// if you found this, the tool works.\n// how was the east line?\n//\n// — D.'] },
    ],
  },
  {
    id: 'dun', seconds: 40, title: ['Dünkü tarih', 'Yesterday’s date'],
    cues: [
      { from: 3, to: 12.5, kind: 'say', who: 'mizan', voice: 'dun-1', cold: true, text: ['Çarşımız kayıt bütünlüğü için kapatılmıştır. İyi akşamlar.', 'The market is closed for record integrity. Good evening.'] },
      { from: 21, to: 26.5, kind: 'title', text: ['mizan-07, dün gece', 'mizan-07, last night'] },
      { from: 29.5, to: 39.5, kind: 'screen', cold: true, text: ['27 Ara 03:14  elle düzeltme, 1 satır\n27 Ara 03:15  oturum kapandı\n\n— D.', '27 Dec 03:14  manual correction, 1 row\n27 Dec 03:15  session closed\n\n— D.'] },
    ],
  },
  {
    id: 'satilik', seconds: 30, title: ['Satılık kayıt', 'Record for sale'],
    cues: [
      { from: 3, to: 9.5, kind: 'title', text: ['Hiç yaşamamış biri için fazla uzun bir kayıt', 'A long record for someone who never lived'] },
      { from: 16, to: 29.5, kind: 'screen', text: ['ad: Deniz\nmeslek: ağ teknisyeni, çekirdek\nkardeş: 1\n\ndurum: SİLİNDİ\nemir: kurumsal ağ, 4. kat', 'name: Deniz\nwork: network technician, core\nsiblings: 1\n\nstatus: DELETED\norder: corporate network, 4th floor'] },
    ],
  },
  {
    id: 'emir', seconds: 35, title: ['Emir', 'The order'],
    cues: [
      { from: 2, to: 11, kind: 'say', who: 'mizan', voice: 'emir-1', cold: true, text: ['Defter yanılmaz. Yanılan, kayıttan çıkarılır.', 'The Ledger is never wrong. Those who are wrong are removed.'] },
      { from: 17, to: 34.5, kind: 'screen', cold: true, text: ['EMİR 0032\n1 kişi: Deniz\nişlem: tam silme\nkardeşinin kaydına dokunulmayacak\n\nimza: BEKÇİ', 'ORDER 0032\n1 person: Deniz\naction: full deletion\nthe sibling’s record is not to be touched\n\nsigned: THE KEEPER'] },
    ],
  },
  {
    id: 'bekci', seconds: 45, title: ['Karşı taraf', 'The other side'],
    cues: [
      { from: 4, to: 9, kind: 'say', who: 'deniz', voice: 'bekci-1', cold: true, text: ['Dokuz yıldır bu ekranlara bakıyorum.', 'I have been watching these screens for nine years.'] },
      { from: 10.5, to: 18, kind: 'say', who: 'deniz', voice: 'bekci-2', cold: true, text: ['Aracını tanıdım, çünkü onu ben yazdım.', 'I knew your tool, because I wrote it.'] },
      { from: 22, to: 30.5, kind: 'say', who: 'deniz', voice: 'bekci-3', text: ['Adımı onlar silmedi. Ben sildim. Seni aramasınlar diye.', 'They did not delete my name. I did. So they would not look for you.'] },
      { from: 34, to: 43.5, kind: 'say', who: 'deniz', voice: 'bekci-4', text: ['Çay hâlâ sıcak. Gel, şunu bitirelim.', 'The tea is still warm. Come on, let’s finish this.'] },
    ],
  },
  {
    id: 'kapi', seconds: 26, title: ['İki kupa', 'Two mugs'],
    cues: [
      { from: 1.5, to: 12.5, kind: 'screen', cold: true, text: ['KAM-2  eski merkez, arka kapı\n03:05  1 kişi, 2 kupa\n03:09  kapıyı çalmadı\n03:14  hâlâ çalmadı', 'CAM-2  old centre, back door\n03:05  1 person, 2 mugs\n03:09  has not knocked\n03:14  still has not knocked'] },
      { from: 14.5, to: 17.5, kind: 'title', text: ['03:16', '03:16'] },
      { from: 18.5, to: 25, kind: 'say', who: 'deniz', voice: 'kapi-1', text: ['Çay soğudu. İçeride yenisini koyarım.', 'The tea’s gone cold. I’ll make a fresh one inside.'] },
    ],
  },
  {
    id: 'merkez', seconds: 22, title: ['İlk ışık', 'First light'],
    cues: [
      { from: 1, to: 6.5, kind: 'title', text: ['Dokuz yıl sonra eski merkezin ışığı yandı', 'After nine years, lights on in the old centre'] },
      { from: 11, to: 21, kind: 'screen', cold: true, text: ['03:12:00  1 satır yazıldı\n03:12:08  1 satır silindi\n\nsilen: ayna-1\nyer: şehir dışı', '03:12:00  1 line written\n03:12:08  1 line deleted\n\ndeleted by: ayna-1\nlocation: outside the city'] },
    ],
  },
  {
    id: 'omurga', seconds: 22, title: ['Denizin altı', 'Under the sea'],
    cues: [
      { from: 1.5, to: 8, kind: 'title', text: ['72 metre derinde sekiz ses, aynı yalan', 'Eight voices, 72 metres down, one lie'] },
      { from: 12, to: 21, kind: 'screen', text: ['ayna-1  Akkıyı\nayna-2  Sarnıç\nayna-3  Yelkenli\n…\nayna-8  yeri bilinmiyor', 'ayna-1  Akkıyı\nayna-2  Sarnıç\nayna-3  Yelkenli\n…\nayna-8  location unknown'] },
    ],
  },
  {
    id: 'ayna', seconds: 26, title: ['Dokuzuncu saniye', 'The ninth second'],
    cues: [
      { from: 1, to: 6.5, kind: 'title', text: ['Sekiz şehirde sekiz kapı', 'Eight doors in eight cities'] },
      { from: 13.2, to: 15, kind: 'title', text: ['Şimdi', 'Now'] },
      { from: 17, to: 25, kind: 'screen', text: ['N. Aksoy’a borç: 1 kalem\n\n8 saniye\n9 saniye\nkayıt yerinde', 'owed to N. Aksoy: 1 pen\n\n8 seconds\n9 seconds\nrecord still there'] },
    ],
  },
  {
    id: 'teklif', seconds: 30, title: ['Teklif', 'The offer'],
    cues: [
      { from: 2, to: 7.5, kind: 'say', who: 'baskan', voice: 'teklif-1', cold: true, text: ['Size bir not bıraktım. Cevap vermediniz.', 'I left you a note. You did not answer.'] },
      { from: 8.5, to: 15.5, kind: 'say', who: 'baskan', voice: 'teklif-2', cold: true, text: ['Bu şehir gerçeği değil, uykuyu istedi. Biz de uykuyu verdik.', 'This city did not ask for the truth. It asked for sleep. So we gave it sleep.'] },
      { from: 17.5, to: 24.5, kind: 'say', who: 'baskan', voice: 'teklif-3', cold: true, text: ['Buyurun, inin. Ne bulursanız bulun, sabah size kızacaklar.', 'Go down, by all means. Whatever you find, in the morning they will be angry with you.'] },
      { from: 26, to: 29.5, kind: 'title', text: ['03:00, bakım yolu açıldı', '03:00, the maintenance route is open'] },
    ],
  },
  {
    id: 'finalsehir', seconds: 60, title: ['Final: Şehir', 'Ending: The city'],
    cues: [
      { from: 1.5, to: 8, kind: 'say', who: 'mizan', voice: 'sehir-1', cold: true, text: ['Defter sizi… Defter sizi… hatırla…', 'The Ledger remem… the Ledger remem…'] },
      { from: 14, to: 24, kind: 'say', who: 'deniz', voice: 'sehir-2', text: ['Pencerelere bak. Herkes kendi adını okuyor.', 'Look at the windows. Everyone is reading their own name.'] },
      { from: 34, to: 42, kind: 'title', text: ['Kepenkler bu kez içeriden açıldı', 'This time the shutters opened from inside'] },
      { from: 49, to: 58.5, kind: 'title', text: ['Şehir hatırladı', 'The city remembered'] },
    ],
  },
  {
    id: 'finaldeniz', seconds: 60, title: ['Final: Deniz', 'Ending: Deniz'],
    cues: [
      { from: 2, to: 13.5, kind: 'screen', text: ['DEFTER > ara: Deniz\n\n1 kişi bulundu.\nkardeş: 1', 'LEDGER > search: Deniz\n\n1 person found.\nsiblings: 1'] },
      { from: 18, to: 26, kind: 'say', who: 'deniz', voice: 'deniz-1', text: ['Adımı dokuz yıldır kimse yüksek sesle söylemedi.', 'Nobody has said my name out loud in nine years.'] },
      { from: 38, to: 47, kind: 'title', text: ['Şehir hiçbir şey fark etmeden uyandı', 'The city woke up without noticing'] },
      { from: 51, to: 59, kind: 'say', who: 'deniz', voice: 'deniz-2', text: ['Kapıyı aç. Ekmek aldım.', 'Open the door. I brought bread.'] },
    ],
  },
];
