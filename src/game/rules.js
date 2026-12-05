export const LAMP_COUNT = 16;
export const POINTS_PER_ROUND = 20;

// tons de vidro, nos mesmos matizes da paleta original
export const LAMP_COLORS = [
  '#F2607F', '#DA5F98', '#AC66B8', '#9879E6',
  '#559CF0', '#35C6C6', '#4FC584', '#F7C23C',
  '#F78747', '#F5675F', '#C877E0', '#2DB6A2',
  '#82D172', '#FBD54F', '#FBA634', '#F18D6B',
];

// [pontuação mínima, tamanho da sequência]
const LEVELS = [
  [1201, 16], [900, 15], [800, 14], [600, 13], [400, 12], [200, 11],
  [150, 10], [100, 8], [50, 6], [10, 4], [0, 2],
];

export const sequenceLength = (score) => LEVELS.find(([min]) => score >= min)[1];

export const makeSequence = (score, random = Math.random) =>
  Array.from({ length: sequenceLength(score) }, () => Math.floor(random() * LAMP_COUNT));

export const initialState = {
  phase: 'idle', // idle | showing | input | success | over
  paused: false,
  sequence: [],
  step: 0, // posição na demonstração ou nos cliques do jogador
  showLit: null,
  wrong: null,
  score: 0,
  round: 0,
};

const newRound = (state, sequence) => ({
  ...state,
  phase: 'showing',
  sequence,
  step: 0,
  showLit: null,
  round: state.round + 1,
});

export function gameReducer(state, action) {
  switch (action.type) {
    case 'start':
      return newRound(initialState, action.sequence);
    case 'next':
      return state.phase === 'success' ? newRound(state, action.sequence) : state;
    case 'showOn':
      return state.phase === 'showing' ? { ...state, showLit: state.sequence[state.step] } : state;
    case 'showOff': {
      if (state.phase !== 'showing') return state;
      const step = state.step + 1;
      return step >= state.sequence.length
        ? { ...state, phase: 'input', step: 0, showLit: null }
        : { ...state, step, showLit: null };
    }
    case 'press': {
      if (state.phase !== 'input' || state.paused) return state;
      if (state.sequence[state.step] !== action.index) {
        return { ...state, phase: 'over', wrong: action.index };
      }
      const step = state.step + 1;
      return step >= state.sequence.length
        ? { ...state, phase: 'success', step, score: state.score + POINTS_PER_ROUND }
        : { ...state, step };
    }
    case 'togglePause':
      if (state.phase === 'idle' || state.phase === 'over') return state;
      return { ...state, paused: !state.paused, showLit: null };
    case 'reset':
      return initialState;
    default:
      return state;
  }
}
