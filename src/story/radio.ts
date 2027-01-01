/** Oyunun radyosu. Parçalar `public/sound/radio`, anonslar `public/voice/<dil>` içindedir; ikisini de `tools/audio` üretir. */
type Text = readonly [tr: string, en: string];
export type Track = { id: string; title: Text };
export type Ident = { id: string; text: Text };
export type Station = { id: string; name: Text; frequency: string; mood: Text; host: 'vapur' | 'sifir' | 'dip'; tracks: readonly Track[]; idents: readonly Ident[] };

export const stations: readonly Station[] = [
  {
    id: 'korfez', name: ['Körfez FM', 'Bay FM'], frequency: '88.4', mood: ['gece, yağmur, yavaş ritim', 'night, rain, slow beats'], host: 'vapur',
    tracks: [
      { id: 'son-vapur', title: ['Son Vapur', 'Last Ferry'] },
      { id: 'islak-kaldirim', title: ['Islak Kaldırım', 'Wet Pavement'] },
      { id: 'cam-bugusu', title: ['Cam Buğusu', 'Fogged Glass'] },
      { id: 'iki-kupa', title: ['İki Kupa', 'Two Mugs'] },
    ],
    idents: [
      { id: 'korfez-1', text: ['Körfez FM. Yağmur sürüyor, vapurlar bu gece çalışmıyor. Siz de acele etmeyin.', 'Bay FM. The rain goes on, and the ferries are not running tonight. No need to hurry.'] },
      { id: 'korfez-2', text: ['Burası Körfez FM. Penceresinde ışık yanan herkese iyi geceler.', 'This is Bay FM. Good night to everyone with a light in the window.'] },
      { id: 'korfez-3', text: ['Körfez FM. Unuttuğunuz bir isim varsa, belki bir şarkı hatırlatır.', 'Bay FM. If there is a name you forgot, maybe a song will bring it back.'] },
    ],
  },
  {
    id: 'sifir', name: ['Sıfır Gün', 'Zero Day'], frequency: '101.0', mood: ['hızlı synth, uzun geceler', 'fast synths, long nights'], host: 'sifir',
    tracks: [
      { id: 'acik-port', title: ['Açık Port', 'Open Port'] },
      { id: 'kok-yetkisi', title: ['Kök Yetkisi', 'Root Access'] },
      { id: 'neon-gecit', title: ['Neon Geçit', 'Neon Gateway'] },
      { id: 'paket-firtinasi', title: ['Paket Fırtınası', 'Packet Storm'] },
    ],
    idents: [
      { id: 'sifir-1', text: ['Sıfır Gün. Henüz yaması çıkmamış müzik.', 'Zero Day. Music with no patch yet.'] },
      { id: 'sifir-2', text: ['Sıfır Gün dinliyorsun. Kapıyı açık bırakma, biz gireriz.', 'You are listening to Zero Day. Don’t leave the door open, or we will come in.'] },
      { id: 'sifir-3', text: ['Burası Sıfır Gün. Adını sormuyoruz. Sadece sesi aç.', 'This is Zero Day. We won’t ask your name. Just turn it up.'] },
    ],
  },
  {
    id: 'dip', name: ['Dip Akıntı', 'Undertow'], frequency: '66.6', mood: ['karanlık, derin, odaklı', 'dark, deep, focused'], host: 'dip',
    tracks: [
      { id: 'soguk-oda', title: ['Soğuk Oda', 'Cold Room'] },
      { id: 'cekirdek', title: ['Çekirdek', 'The Core'] },
      { id: 'golge-trafik', title: ['Gölge Trafik', 'Shadow Traffic'] },
    ],
    idents: [
      { id: 'dip-1', text: ['Dip Akıntı. Burada kayıt tutulmuyor.', 'Undertow. Nothing is recorded here.'] },
      { id: 'dip-2', text: ['Dip Akıntı. Bizi duyuyorsan, hâlâ bağlısın.', 'Undertow. If you can hear us, you are still connected.'] },
      { id: 'dip-3', text: ['Bu frekans aslında yok. İyi dinlemeler.', 'This frequency does not exist. Enjoy the music.'] },
    ],
  },
];

/**
 * Liman telsizi: 3. bölümden sonra her bölüm başında bir kez okunur ve proxy'lerin yeni türlerini söyler.
 * Sesi kayıtlı olduğu için yazı elle durur; `kindsIn` değişirse test uyarır, sesler yeniden üretilir.
 */
export const harbour: Readonly<Record<number, Ident>> = {
  3: { id: 'liman-3', text: ['Liman telsizi. Hızlı hatlar Tuzburnu ve Gökliman. Dayanıklılar Uzunkaya ve Demirhan. Kalan ikisi dengeli. Eski rotanıza güvenmeyin.', 'Harbour radio. Fast lines: Tuzburnu and Gökliman. Sturdy: Uzunkaya and Demirhan. The other two are balanced. Do not trust your old route.'] },
  4: { id: 'liman-4', text: ['Liman telsizi. Hızlı hatlar Akfener ve Gökliman. Dayanıklılar Tuzburnu ve Kırlangıç. Kalan ikisi dengeli. Dün işe yarayan yolu bugün herkes biliyor.', 'Harbour radio. Fast lines: Akfener and Gökliman. Sturdy: Tuzburnu and Kırlangıç. The other two are balanced. Everyone knows the way that worked yesterday.'] },
  5: { id: 'liman-5', text: ['Liman telsizi. Hızlı hatlar Akfener ve Demirhan. Dayanıklılar Kırlangıç ve Uzunkaya. Kalan ikisi dengeli. Hat bu gece kalabalık, sıranızı bekleyin.', 'Harbour radio. Fast lines: Akfener and Demirhan. Sturdy: Kırlangıç and Uzunkaya. The other two are balanced. The line is busy tonight, so wait your turn.'] },
  6: { id: 'liman-6', text: ['Liman telsizi. Hızlı hatlar Tuzburnu ve Kırlangıç. Dayanıklılar Akfener ve Uzunkaya. Kalan ikisi dengeli. Yeni yılınız kutlu olsun.', 'Harbour radio. Fast lines: Tuzburnu and Kırlangıç. Sturdy: Akfener and Uzunkaya. The other two are balanced. Happy New Year.'] },
  7: { id: 'liman-7', text: ['Liman telsizi. Hızlı hatlar Uzunkaya ve Demirhan. Dayanıklılar Tuzburnu ve Kırlangıç. Kalan ikisi dengeli. Körfezde sis var, yavaş gidin.', 'Harbour radio. Fast lines: Uzunkaya and Demirhan. Sturdy: Tuzburnu and Kırlangıç. The other two are balanced. There is fog in the bay, so go slowly.'] },
  8: { id: 'liman-8', text: ['Liman telsizi. Hızlı hatlar Gökliman ve Uzunkaya. Dayanıklılar Tuzburnu ve Akfener. Kalan ikisi dengeli. Kısa konuşun, dinleyen var.', 'Harbour radio. Fast lines: Gökliman and Uzunkaya. Sturdy: Tuzburnu and Akfener. The other two are balanced. Keep it short, someone is listening.'] },
  9: { id: 'liman-9', text: ['Liman telsizi. Hızlı hatlar Kırlangıç ve Demirhan. Dayanıklılar Akfener ve Gökliman. Kalan ikisi dengeli. Bu son duyurumuz. Yolunuz açık olsun.', 'Harbour radio. Fast lines: Kırlangıç and Demirhan. Sturdy: Akfener and Gökliman. The other two are balanced. This is our last announcement. Safe travels.'] },
};
