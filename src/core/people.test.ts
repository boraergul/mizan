import { expect, describe, it } from 'vitest';
import { people } from '../story/people';
import { texts } from '../story';
import { missions } from './content';
import { contract } from './contracts';
import { newGame, openMissions, type GameState } from './game';
import { isMet, jobsWith, metPeople, senderOf, stageOf } from './people';
import { doneBefore, everyJob } from './testkit';

const person = (id: string) => people.find((p) => p.id === id)!;
const before = (job: string): GameState => ({ ...newGame(), completed: doneBefore(job) });
const after = (job: string): GameState => ({ ...newGame(), completed: [...doneBefore(job), job] });
const card = (state: GameState, id: string) => {
  const { role, text } = stageOf(state, person(id));
  return [...role, ...text].join(' ');
};

describe('Kişiler', () => {
  it('posta yazan herkesin tek bir kartı vardır ve adı postadakiyle aynıdır', () => {
    for (const m of everyJob.filter((m) => m.id !== 'sessizlik')) {
      const owners = people.filter((p) => p.jobs.includes(m.id));
      expect(owners.map((p) => p.id), m.id).toHaveLength(1);
      const from = texts.tr[`mail.${m.id}.from`]!;
      const own = from.includes(owners[0]!.name[0]) || from.startsWith('Cihazdan') || from === 'Bilinmeyen gönderen';
      expect(own, `${m.id}: ${from}`).toBe(true);
    }
    for (const p of people) for (const id of p.jobs) expect(everyJob.some((m) => m.id === id), id).toBe(true);
  });
  it('kart kişi yazmadan açılmaz; yeni oyunda yalnız Deniz ve ilk müşteri bilinir', () => {
    expect(metPeople(newGame()).map((p) => p.id)).toEqual(['deniz', 'nermin']);
    for (const p of people.filter((p) => !p.faction && p.knownAfter === undefined)) {
      const index = missions.findIndex((m) => m.id === p.jobs[0]);
      expect(isMet(before(p.jobs[0]!), p), p.id).toBe(true);
      if (index > 0) expect(isMet(before(missions[index - 1]!.id), p), p.id).toBe(false);
    }
    expect(isMet(before('sifir'), person('marti'))).toBe(false);
    expect(isMet({ ...before('avukat'), choices: { ambar: 'bildir', ruhsat: 'esnaf' } }, person('marti'))).toBe(true);
  });
  it('sürprizleri erken söylemez', () => {
    const family = /kardeş|sibling/i;
    for (const m of missions.slice(0, missions.findIndex((m) => m.id === 'denizkayit') + 1)) {
      for (const p of metPeople(before(m.id))) expect(card(before(m.id), p.id), `${m.id} ${p.id}`).not.toMatch(family);
    }
    expect(card(after('denizkayit'), 'deniz')).toMatch(family);
    expect(card(before('bekcioda'), 'bekci')).not.toMatch(/Bekçi, Deniz|was Deniz/);
    expect(card(before('bekcioda'), 'deniz')).not.toMatch(/Bekçi|Keeper/);
    expect(card(after('bekcioda'), 'bekci')).toMatch(/Deniz’miş/);
  });
  it('aşamalar hikâye sırasıyla ve iki dilde doludur', () => {
    for (const p of people) {
      const order = p.stages.map((s) => (s.after === null ? -1 : missions.findIndex((m) => m.id === s.after)));
      expect(order, p.id).toEqual([...order].sort((a, b) => a - b));
      expect(order.slice(1).every((i) => i >= 0), p.id).toBe(true);
      for (const s of p.stages) for (const text of [...s.role, ...s.text, ...p.name]) expect(text.trim()).toBeTruthy();
    }
  });
  it('işler sırası gelince karta düşer', () => {
    expect(jobsWith(newGame(), person('nermin'))).toEqual(['kirtasiye']);
    expect(jobsWith(before('sube'), person('elif'))).toEqual(['arsiv', 'sube']);
  });
  it('sözleşmeleri hikâyedeki kişiler vermez', () => {
    const names = people.map((p) => p.name[0]);
    for (let n = 1; n <= 60; n++) expect(names).not.toContain(contract(n, 5, false).params.person);
    expect(senderOf(openMissions(before('sube')).at(-1)!.id)).toBeNull();
  });
});
