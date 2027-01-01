import { people, type Person } from '../story/people';
import { missions } from './content';
import { isInvited, storyDone, type GameState } from './game';

const at = (job: string) => missions.findIndex((m) => m.id === job);

/** Kişi yazdıysa, baştan biliniyorsa ya da topluluğu davet ettiyse kartı açıktır. */
export function isMet(state: GameState, { jobs, knownAfter, faction }: Person): boolean {
  if (faction) return state.faction === faction || isInvited(state, faction) || jobs.some((id) => state.completed.includes(id));
  if (knownAfter !== undefined) return knownAfter === null || state.completed.includes(knownAfter);
  return storyDone(state) >= at(jobs[0]!);
}

/** Tanınan kişiler, listedeki sırasıyla. */
export const metPeople = (state: GameState): Person[] => people.filter((p) => isMet(state, p));

/** Kartın bugünkü hâli: bitmiş görevlere bağlı son aşama. */
export const stageOf = (state: GameState, person: Person) => person.stages.findLast((s) => s.after === null || state.completed.includes(s.after))!;

/** Kişiyle yapılan ve sırası gelmiş işler. */
export const jobsWith = (state: GameState, person: Person): string[] =>
  person.jobs.filter((id) => state.completed.includes(id) || missions[storyDone(state)]?.id === id);

/** Postayı yazan kişi; sözleşmelerin ve ortak mektubun kartı yoktur. */
export const senderOf = (job: string): Person | null => people.find((p) => p.jobs.includes(job)) ?? null;
