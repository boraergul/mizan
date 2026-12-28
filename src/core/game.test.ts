import { describe, expect, it } from 'vitest';
import { newGame, nextStep, reduce, type Action, type GameState } from './game';

function play(actions: Action[], from: GameState = newGame()) {
  let state = from;
  let keys: string[] = [];
  for (const a of actions) {
    const step = reduce(state, a);
    state = step.state;
    keys = step.events.map((e) => e.key);
  }
  return { state, keys };
}
const tick = (seconds: number): Action => ({ type: 'tick', seconds });
const inside: Action[] = [
  { type: 'scan' },
  { type: 'setTool', modules: ['tunel', 'kirici'] },
  { type: 'connect' },
  { type: 'run', module: 'tunel' },
  tick(10),
  { type: 'run', module: 'kirici' },
  tick(10),
];

describe('görev akışı', () => {
  it('doğru araç ve dosyayla görev biter, ödül verilir', () => {
    const { state } = play([...inside, { type: 'download', file: 'yedek-13-kasim.csv' }, tick(8), { type: 'disconnect' }]);
    expect(state.completed).toBe(true);
    expect(state.credits).toBe(300);
    expect(state.report?.kind).toBe('success');
    expect(state.report?.trace).toBeCloseTo(20 + 28 * 0.05);
    expect(state.report?.traceByModule).toEqual({ tunel: 10, kirici: 10 });
  });
  it('yanlış yedek görevi bitirmez', () => {
    const { state, keys } = play([...inside, { type: 'download', file: 'yedek-14-kasim.csv' }, tick(8)]);
    expect(keys).toEqual(['event.wrongFile']);
    expect(state.hasObjective).toBe(false);
  });
  it('iz dolunca yakalanır, 25 kredi öder ve yeniden deneyebilir', () => {
    const { state } = play([...inside, tick(1000)]);
    expect(state.report?.kind).toBe('caught');
    expect(state.credits).toBe(175);
    const again = play([{ type: 'closeReport' }, { type: 'connect' }], state).state;
    expect(again.session?.elapsed).toBe(0);
    expect(again.attempts).toBe(2);
  });
  it('ceza bakiyeyi sıfırın altına indirmez', () => {
    expect(play([...inside, tick(1000)], { ...newGame(), credits: 10 }).state.credits).toBe(0);
  });
  it('görev almadan çıkmak ceza getirmez', () => {
    const { state } = play([...inside, { type: 'disconnect' }]);
    expect(state.credits).toBe(200);
    expect(state.report).toBeNull();
  });
});

describe('araç kurma', () => {
  it('yuva sayısını aşmaz', () => {
    const { state, keys } = play([{ type: 'setTool', modules: ['tunel', 'kirici', 'temizleyici'] }]);
    expect(keys).toEqual(['error.noSlot']);
    expect(state.tool).toEqual([]);
  });
  it('sahip olunmayan modülü reddeder', () => {
    expect(play([{ type: 'setTool', modules: ['susturucu'] }]).keys).toEqual(['error.notOwned']);
  });
  it('eksik modülü adıyla söyler', () => {
    const step = reduce(
      play([{ type: 'scan' }, { type: 'setTool', modules: ['kirici'] }, { type: 'connect' }]).state,
      { type: 'run', module: 'kirici' },
    );
    expect(step.events[0]).toMatchObject({
      key: 'error.missingModule',
      params: { module: { key: 'module.tunel' }, layer: { key: 'layer.duvar' } },
    });
  });
  it('ilk uygun aracın kurulduğu anı yalnızca bir kez ölçer', () => {
    const { state } = play([
      tick(5),
      { type: 'setTool', modules: ['kirici'] },
      tick(5),
      { type: 'addModule', module: 'tunel' },
      tick(5),
      { type: 'removeModule', module: 'tunel' },
      { type: 'addModule', module: 'tunel' },
    ]);
    expect(state.firstToolAt).toBe(10);
  });
});

describe('duraklatma', () => {
  it('iz ve saat ilerlemez, eylemler beklemeye alınır', () => {
    const before = play(inside).state;
    const { state, keys } = play([{ type: 'togglePause' }, tick(60), { type: 'list' }], before);
    expect(keys).toEqual(['error.paused']);
    expect(state.session).toEqual(before.session);
    expect(state.clock).toBe(before.clock);
  });
});

it('sıradaki iş satırı akışı izler', () => {
  const steps = inside.map((_, i) => nextStep(play(inside.slice(0, i + 1)).state));
  expect(steps).toEqual(['build', 'connect', 'pass', 'wait', 'pass', 'wait', 'search']);
});
