import { describe, expect, test } from 'vitest';
import { computeLayout } from './layout';
import { gameReducer, initialState, makeSequence, sequenceLength } from './rules';

const run = (state, ...actions) => actions.reduce(gameReducer, state);
const show = [{ type: 'showOn' }, { type: 'showOff' }];
const waitingInput = () => run(initialState, { type: 'start', sequence: [3, 7] }, ...show, ...show);

describe('regras', () => {
  test('a sequência cresce com a pontuação', () => {
    expect([0, 20, 60, 100, 1200, 1220].map(sequenceLength)).toEqual([2, 4, 6, 8, 15, 16]);
    expect(makeSequence(0, () => 0.999)).toEqual([15, 15]);
  });

  test('acertar a sequência soma 20 pontos', () => {
    const state = run(waitingInput(), { type: 'press', index: 3 }, { type: 'press', index: 7 });
    expect(state).toMatchObject({ phase: 'success', score: 20 });
  });

  test('errar encerra o jogo', () => {
    expect(run(waitingInput(), { type: 'press', index: 0 })).toMatchObject({ phase: 'over', wrong: 0 });
  });

  test('pausar não perde o progresso e bloqueia cliques', () => {
    const paused = run(waitingInput(), { type: 'press', index: 3 }, { type: 'togglePause' }, { type: 'press', index: 0 });
    expect(paused).toMatchObject({ phase: 'input', paused: true, step: 1 });
  });
});

describe('layout', () => {
  test.each([[2560, 1440], [1920, 1080], [1366, 650], [1024, 768], [768, 1024], [390, 844], [844, 390], [667, 375], [320, 568]])('a grade cabe em %ix%i', (w, h) => {
    const { lamps, cell, cord, header, footer } = computeLayout(w, h);
    for (const { x, y } of lamps) {
      expect(x - cell / 2).toBeGreaterThanOrEqual(0);
      expect(x + cell / 2).toBeLessThanOrEqual(w);
      expect(y - cell / 2).toBeGreaterThanOrEqual(header - 0.5);
      expect(y + cell / 2).toBeLessThanOrEqual(h - footer + 0.5);
    }
    expect(cord.length).toBeGreaterThan(0);
  });
});
