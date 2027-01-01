import type { L } from './job';

/** Bölüm açılış ekranları. Resim, o ana kadar görülmüş ya da olay söylemeyen bir video karesidir. Bölüm adları src/i18n içindedir. */
export const chapters: readonly { image: string; text: L }[] = [
  { image: 'acilis', text: [
    'Dokuz yıl önce şehir on bir gün karanlıkta kaldı. Son gece Deniz’le telsizde konuşuyordun. Ailen kadar yakındı. Sonra Mizan’ın Defter’i geldi ve “böyle biri yaşamadı” dedi. Sen hatırlıyorsun, bu yüzden kimse sana iş vermiyor.\n\nDeniz’in eski cihazı bugün açıldı. İlk müşterin Nermin Hanım: borç defteri bir gecede silinmiş.',
    'Nine years ago the city spent eleven days in the dark. On the last night you were talking to Deniz on the radio. Deniz was as close as family. Then Mizan’s Ledger arrived and said no such person had ever lived. You remember, and that is why nobody will give you work.\n\nToday Deniz’s old device switched on. Your first customer is Nermin, whose credit book was wiped overnight.',
  ] },
  { image: 'dun', text: ['Cihaz çalışıyor ve mahalle bunu duydu. Çarşıda herkesin kaydı biraz yanlış.', 'The device works, and word gets around. In the market, everyone’s record is slightly wrong.'] },
  { image: 'satilik', text: ['Şehrin geçmişi bodrumlarda satılıyor. Alıcılar adını vermiyor, satıcılar fiş veriyor.', 'The city’s past is for sale in basements. The buyers give no names. The sellers give receipts.'] },
  { image: 'emir', text: ['Silme emirleri bir şirketin dördüncü katından çıkıyor. Girişte ziyaretçi kartı soruyorlar.', 'The deletion orders come from the fourth floor of a company. Reception will ask for your visitor’s pass.'] },
  { image: 'bekci', text: ['Duvarın öbür yanında biri var. Seni kaç kez yakalayabilirdi, yakalamadı.', 'There is someone on the other side of the wall. They could have caught you many times, and they didn’t.'] },
  { image: 'imza', text: ['Yeni yıl geldi. Eski merkezin kapısında dokuz yıllık bir kilit var. Kepçeler de yolda.', 'It is a new year. There is a nine-year-old lock on the door of the old centre. The diggers are on their way.'] },
  { image: 'merkez', text: ['Yazdığınız satırı şehrin dışından biri siliyor. İz, denizin altına iniyor.', 'Someone outside the city is deleting the line you wrote. The trail goes under the sea.'] },
  { image: 'omurga', text: ['Sekiz makine aynı yalanı söylüyor. Biri susarsa ötekiler onu düzeltiyor.', 'Eight machines are telling the same lie. If one goes quiet, the others correct it.'] },
  { image: 'ayna', text: ['Aynalar sustu. Şehir hâlâ uyuyor ve geriye tek bir soru kaldı: gerçek nerede duruyor?', 'The mirrors are silent. The city is still asleep, and one question is left: where is the truth kept?'] },
];
