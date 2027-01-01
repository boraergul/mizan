import type { Format, Mission } from './content';
import { shuffleLayers } from './order';

/**
 * Hikâye görevlerinin arasında ve sonrasında gelen işler. Sayıları sınırsızdır: her sözleşme,
 * numarasından üretilir ve aynı numara aynı bölümde hep aynı işi verir. Kurallar rastgelelik kullanmaz.
 */

/** Hikâyede kartı olan kimse burada geçmez; yoksa oyuncu onu iş gereği tanıdığını sanır. */
const people = ['Gülten Işık', 'Orhan Bulut', 'Sevgi Kurt', 'Nuri Tan', 'Nazlı Avcı', 'Halil Sarı', 'Feride Oral', 'Rıza Demir', 'İsmet Yalın', 'Hakan Tuna', 'Selim Kaya'];
const companies = [
  ['Gökliman Sigorta', 'gokliman-sigorta'],
  ['Akfener Su İdaresi', 'akfener-su'],
  ['Demirhan Çelik', 'demirhan-celik'],
  ['Mavi Hat Tramvay', 'mavi-hat'],
  ['Uzunkaya Madencilik', 'uzunkaya-maden'],
  ['Kıyı Bankası', 'kiyi-bankasi'],
  ['Tuzburnu Tersanesi', 'tuzburnu-tersane'],
] as const;
const traps = ['parolalar.txt', 'maaslar-gizli.csv', 'yonetim-ozel.txt', 'kasa-sifresi.txt', 'yedek-anahtar.pem'];
const spots = [{ x: 82, y: 52 }, { x: 74, y: 20 }, { x: 90, y: 82 }, { x: 80, y: 66 }, { x: 58, y: 90 }];

const pick = <T>(list: readonly T[], n: number): T => list[n % list.length]!;

type Puzzle = Pick<Mission, 'textId' | 'files' | 'objectiveFile' | 'clueFile'> & { params: Record<string, string | number> };

/** Beş bulmaca kalıbı sırayla gelir; doğru dosya her seferinde bir belgeden çıkarılır. */
function puzzle(level: number, person: string, sizeMb: number): Puzzle {
  const answer = (level * 7) % 4;
  const small = 0.1;
  const slots = [0, 1, 2, 3];
  if (level % 5 === 0) {
    const codes = slots.map((i) => 4000 + level * 13 + i * 111);
    const names = slots.map((i) => `defter-${'dbac'[i]}.csv`);
    const index = Object.fromEntries(slots.flatMap((i) => [[`c${i}`, codes[i]!], [`f${i}`, names[i]!]]));
    return {
      textId: 'fatura',
      params: { code: codes[answer]! },
      clueFile: 'dizin.txt',
      objectiveFile: names[answer]!,
      files: [
        { name: 'dizin.txt', text: 'file.fatura.dizin', params: index, sizeMb: small },
        ...slots.map((i) => ({ name: names[i]!, text: 'file.fatura.kayit', params: { code: codes[i]! }, sizeMb })),
      ],
    };
  }
  if (level % 5 === 1) {
    const others = slots.map((i) => (i === answer ? person : pick(people.filter((p) => p !== person), level + i * 3)));
    const names = slots.map((i) => `kamera-${i + 1}.log`);
    return {
      textId: 'nobet',
      params: {},
      clueFile: 'nobet.txt',
      objectiveFile: names[answer]!,
      files: [
        { name: 'nobet.txt', text: 'file.nobet.liste', params: Object.fromEntries(slots.map((i) => [`p${i}`, others[i]!])), sizeMb: small },
        ...slots.map((i) => ({ name: names[i]!, text: 'file.nobet.kayit', params: { n: i + 1 }, sizeMb })),
      ],
    };
  }
  if (level % 5 === 2) {
    const codes = slots.map((i) => 700 + ((level * 17 + i * 23) % 290));
    const names = slots.map((i) => `depo-${'kgdb'[i]}.csv`);
    const params = Object.fromEntries(slots.flatMap((i) => [[`c${i}`, codes[i]!], [`f${i}`, names[i]!]]));
    return {
      textId: 'kargo',
      params: { code: codes[answer]! },
      clueFile: 'raflar.txt',
      objectiveFile: names[answer]!,
      files: [
        { name: 'raflar.txt', text: 'file.kargo.raf', params, sizeMb: small },
        ...slots.map((i) => ({ name: names[i]!, text: 'file.kargo.kayit', params: { code: codes[i]! }, sizeMb })),
      ],
    };
  }
  if (level % 5 === 3) {
    // Şikâyet edilen sayaç, okuması en yüksek olandır.
    const names = slots.map((i) => `sayac-${i + 1}.log`);
    const values = slots.map((i) => (i === answer ? 900 + (level % 90) : 110 + ((level * 31 + i * 57) % 480)));
    return {
      textId: 'sayac',
      params: {},
      clueFile: 'okumalar.txt',
      objectiveFile: names[answer]!,
      files: [
        { name: 'okumalar.txt', text: 'file.sayac.liste', params: Object.fromEntries(slots.map((i) => [`v${i}`, values[i]!])), sizeMb: small },
        ...slots.map((i) => ({ name: names[i]!, text: 'file.sayac.kayit', params: { n: i + 1, v: values[i]! }, sizeMb })),
      ],
    };
  }
  // Değişiklik gecesinden önceki son yedek aranır.
  const first = 4 + (level % 15);
  const night = first + answer + 1;
  const names = slots.map((i) => `yedek-${first + i}.db`);
  return {
    textId: 'surum',
    params: {},
    clueFile: 'degisiklik.txt',
    objectiveFile: names[answer]!,
    files: [
      { name: 'degisiklik.txt', text: 'file.surum.gece', params: { night }, sizeMb: small },
      ...slots.map((i) => ({ name: names[i]!, text: 'file.surum.kayit', params: { day: first + i }, sizeMb })),
    ],
  };
}

const kinds = ['duvar', 'kimlik', 'kayit', 'sifre', 'cihaz'] as const;
const ports = [443, 22, 514, 990, 802];
/** Bölümün hedeflerindeki katman sayısı ve EDR'nin sabrı. */
const depth = [0, 3, 3, 4, 4, 5, 5, 5, 5, 5];
const patience = [0, null, 8, 6, 5, 4, 5, 5, 5, 5];
/** Dosya boyutu MB olarak; büyüyen hatlarla birlikte artar. */
const weights = [0, 15, 24, 33, 100, 1200, 5000, 15000, 40000, 70000];
/** Kümedeki kapı sayısı; oyuncu bir önceki bölümde gördüğü kadarıyla karşılaşır. */
const clusters = [1, 1, 1, 1, 1, 2, 2, 4, 4, 6];
const encodings: Format[] = ['hex', 'base64', 'parcali'];

/**
 * `over`: hikâye bitti. Hikâye sürerken sözleşmeler bir önceki bölümün gücündedir ve yalnızca
 * oyuncunun daha önce gördüğü savunmaları kullanır; bittikten sonra hepsi birlikte gelebilir.
 */
function build(n: number, chapter: number, over: boolean): Mission {
  const layerLevel = over ? 9 : Math.max(1, chapter - 1);
  const known = over ? 10 : chapter;
  const gates = n % 3 === 1 ? clusters[chapter]! : 1;
  const person = pick(people, n * 3);
  const [company, host] = pick(companies, n);
  const { params, files, ...rest } = puzzle(n, person, weights[chapter]!);
  const trapFile = known > 2 && n % 2 === 1 ? pick(traps, n) : null;
  if (trapFile) {
    files.push(
      { name: 'uyari.txt', text: 'file.uyari', params: { trap: trapFile }, sizeMb: 0.1 },
      { name: trapFile, text: 'event.trap', sizeMb: 2 },
    );
  }
  return {
    ...rest,
    id: `sozlesme-${n}`,
    kind: 'contract',
    faction: null,
    chapter,
    params: { ...params, person, company },
    host: `${host}.example`,
    address: `198.51.100.${(n * 37) % 250}`,
    map: pick(spots, n),
    traceLimit: 100,
    edrSeconds: n % 3 === 2 ? null : patience[chapter]!,
    alarmAt: known > 2 && n % 4 !== 1 ? 30 : null,
    waf: known > 3 && n % 3 === 0 ? pick(encodings, n) : null,
    siemSeconds: known > 4 && n % 2 === 0 ? 12 : null,
    soarAt: known > 5 && n % 5 < 2 ? 46 : null,
    bekci: false,
    windowSeconds: gates > 1 ? (chapter > 8 ? 12 : 20) : null,
    failoverSeconds: known > 6 && n % 4 === 2 ? 25 : null,
    cutAt: known > 7 && n % 5 === 3 ? 25 : null,
    pivot: null,
    trapFile,
    layers: shuffleLayers(kinds.slice(0, depth[chapter]).map((type, i) => {
      const clustered = i === 1 + (n % 2) ? gates : 1;
      // Çok kapılı katman bir seviye zayıftır; yoksa tek başına izin yarısını doldurur.
      return { type, level: clustered > 2 ? layerLevel - 1 : layerLevel, port: ports[i]!, gates: clustered };
    }), `sozlesme-${n}`),
    files: files.sort((a, b) => a.name.localeCompare(b.name, 'en')),
    choice: null,
    video: null,
  };
}

const made = new Map<string, Mission>();

export function contract(n: number, chapter: number, over: boolean): Mission {
  const key = `${n}/${chapter}/${over}`;
  const known = made.get(key) ?? build(n, chapter, over);
  made.set(key, known);
  return known;
}
