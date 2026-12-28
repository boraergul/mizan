import { missions, type Mission } from './content';

/**
 * Hikâye görevlerinden sonra gelen işler. Sayıları sınırsızdır: her seviye, numarasından üretilir
 * ve aynı numara her zaman aynı işi verir. Kurallar rastgelelik kullanmaz.
 */

const people = ['Hülya Er', 'Orhan Bulut', 'Seda Koç', 'Nuri Tan', 'Derya Aslan', 'Kemal Uçar', 'Aylin Taş', 'Rıza Demir', 'Meral Gün', 'Tarık Sezer', 'Pınar Ay'];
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

const FIRST_CHAPTER = 3;
const LAST_CHAPTER = 6;
const LEVELS_PER_CHAPTER = 6;

export type LevelPlan = { chapter: number; layerLevel: number; startsChapter: boolean };

/** Bölümün ilk iki işi bir önceki bölümün gücündedir; oyuncu yükseltme parasını orada kazanır. */
export function planOf(level: number): LevelPlan {
  const step = level - missions.length - 1;
  const raw = FIRST_CHAPTER + Math.floor(step / LEVELS_PER_CHAPTER);
  const chapter = Math.min(LAST_CHAPTER, raw);
  const within = step % LEVELS_PER_CHAPTER;
  const easing = raw <= LAST_CHAPTER && within < 2;
  return { chapter, layerLevel: easing ? chapter - 1 : chapter, startsChapter: raw <= LAST_CHAPTER && within === 0 };
}

const pick = <T>(list: readonly T[], n: number): T => list[n % list.length]!;

type Puzzle = Pick<Mission, 'textId' | 'files' | 'objectiveFile' | 'clueFile'> & { params: Record<string, string | number> };

/** Üç bulmaca kalıbı sırayla gelir; doğru dosya her seferinde bir belgeden çıkarılır. */
function puzzle(level: number, person: string, sizeMb: number): Puzzle {
  const answer = (level * 7) % 4;
  const small = 0.1;
  const slots = [0, 1, 2, 3];
  if (level % 3 === 0) {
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
  if (level % 3 === 1) {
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

function contract(level: number): Mission {
  const { chapter, layerLevel } = planOf(level);
  const person = pick(people, level * 3);
  const [company, host] = pick(companies, level);
  const sizeMb = 16 + chapter * 4;
  const { params, files, ...rest } = puzzle(level, person, sizeMb);
  // Honeypot her tek seviyede, EDR üç işin ikisinde, takip dört işin üçünde vardır.
  const trapFile = level % 2 === 1 ? pick(traps, level) : null;
  if (trapFile) {
    files.push(
      { name: 'uyari.txt', text: 'file.uyari', params: { trap: trapFile }, sizeMb: 0.1 },
      { name: trapFile, text: 'event.trap', sizeMb: 2 },
    );
  }
  return {
    ...rest,
    id: `sozlesme-${level}`,
    chapter,
    params: { ...params, person, company },
    host: `${host}.example`,
    address: `198.51.100.${(level * 37) % 250}`,
    map: pick(spots, level),
    traceLimit: 100,
    edrSeconds: level % 3 === 2 ? null : 8,
    alarmAt: level % 4 === 1 ? null : 30,
    trapFile,
    layers: [
      { type: 'duvar', level: layerLevel, port: 443 },
      { type: 'kimlik', level: layerLevel, port: 22 },
      { type: 'kayit', level: layerLevel, port: 514 },
    ],
    files: files.sort((a, b) => a.name.localeCompare(b.name, 'en')),
  };
}

const made = new Map<number, Mission>();

/** Seviye 1'den başlar. */
export function missionAt(level: number): Mission {
  const story = missions[level - 1];
  if (story) return story;
  const known = made.get(level) ?? contract(level);
  made.set(level, known);
  return known;
}
