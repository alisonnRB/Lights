import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import PullCord from './PullCord';
import { playPowerDown, playCascade, playSwitch, unlockAudio } from '../audio/switchAudio';
import { computeLayout } from '../game/layout';
import { gameReducer, initialState, LAMP_COLORS, LAMP_COUNT, makeSequence } from '../game/rules';
import { useLightLoop } from '../render/useLightLoop';
import { words } from '../i18n';
import { load, save } from '../storage';

const FLASH_MS = 360;
const SHOW_ON_MS = 540;
const SHOW_GAP_MS = 320;
const FIRST_GAP_MS = 850;

const soundFor = (index) => ({
  pan: ((index % 4) - 1.5) / 2,
  pitch: 1.18 - Math.floor(index / 4) * 0.12,
});

function useLayout() {
  const [layout, setLayout] = useState(() => computeLayout(window.innerWidth, window.innerHeight));
  useEffect(() => {
    const update = () => setLayout(computeLayout(window.innerWidth, window.innerHeight));
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  return layout;
}

export default function Game({ language }) {
  const t = words[language];
  const [state, dispatch] = useReducer(gameReducer, initialState);
  const { phase, paused, step, showLit, score, sequence, wrong } = state;
  const [best, setBest] = useState(() => load('best', 0));
  const [record, setRecord] = useState(false);
  const [showCard, setShowCard] = useState(false);
  const layout = useLayout();

  const canvasRef = useRef(null);
  const lampRefs = useRef([]);
  const levelsRef = useRef(new Float32Array(LAMP_COUNT));
  const flashes = useRef(new Float64Array(LAMP_COUNT));
  const phaseStart = useRef(0);
  const live = useRef(state);
  live.current = state;

  // quanto cada lâmpada deve brilhar agora
  const getTarget = useCallback((i, now) => {
    const { phase, showLit, wrong, paused } = live.current;
    const since = now - phaseStart.current;
    if (paused) return 0;
    if (phase === 'over') {
      // a lâmpada errada "respira" duas vezes, sem piscar de forma brusca
      return i === wrong && since < 1300 ? Math.sin((since / 650) * Math.PI) ** 2 * 0.9 : 0;
    }
    if (showLit === i || flashes.current[i] > now) return 1;
    if (phase === 'success') {
      const column = (i % 4) + Math.floor(i / 4);
      const d = since - 340 - column * 75;
      return d > 0 && d < 150 ? 0.5 : 0;
    }
    return 0;
  }, []);

  const webgl = useLightLoop({ canvasRef, lampRefs, levelsRef, layout, getTarget });

  useEffect(() => {
    phaseStart.current = performance.now();
  }, [phase]);

  // demonstração da sequência
  useEffect(() => {
    if (phase !== 'showing' || paused) return undefined;
    const lit = showLit !== null;
    const wait = lit ? SHOW_ON_MS : step === 0 ? FIRST_GAP_MS : SHOW_GAP_MS;
    const id = setTimeout(() => {
      const index = sequence[step];
      playSwitch({ ...soundFor(index), on: !lit });
      dispatch({ type: lit ? 'showOff' : 'showOn' });
    }, wait);
    return () => clearTimeout(id);
  }, [phase, paused, step, showLit, sequence]);

  useEffect(() => {
    if (phase !== 'success' || paused) return undefined;
    const cascade = setTimeout(playCascade, 340);
    const next = setTimeout(() => dispatch({ type: 'next', sequence: makeSequence(score) }), 1500);
    return () => {
      clearTimeout(cascade);
      clearTimeout(next);
    };
  }, [phase, paused, score]);

  useEffect(() => {
    if (score > best) {
      setBest(score);
      setRecord(true);
      save('best', score);
    }
  }, [score, best]);

  useEffect(() => {
    if (phase !== 'over') {
      setShowCard(false);
      return undefined;
    }
    playPowerDown();
    const id = setTimeout(() => setShowCard(true), 1400);
    return () => clearTimeout(id);
  }, [phase]);

  const press = (index) => {
    if (phase === 'over' || phase === 'showing' || phase === 'success' || paused) return;
    unlockAudio();
    // antes de começar, as lâmpadas podem ser testadas livremente
    flashes.current[index] = performance.now() + FLASH_MS;
    playSwitch(soundFor(index));
    dispatch({ type: 'press', index });
  };

  const pullCord = () => {
    if (phase === 'idle') {
      setRecord(false);
      dispatch({ type: 'start', sequence: makeSequence(0) });
    } else {
      dispatch({ type: 'togglePause' });
    }
  };

  // a sombra da cordinha foge da luz mais forte
  const { cord } = layout;
  const shadowOffset = useMemo(() => () => {
    let x = 16 * 0.2;
    let y = 22 * 0.2;
    let weight = 0.2;
    layout.lamps.forEach((lamp, i) => {
      const level = levelsRef.current[i];
      if (level < 0.01) return;
      const dx = cord.x - lamp.x;
      const dy = cord.length * 0.6 - lamp.y;
      const d = Math.hypot(dx, dy) || 1;
      x += (dx / d) * 34 * level;
      y += (dy / d) * 34 * level;
      weight += level;
    });
    return [x / weight, y / weight];
  }, [layout, cord]);

  const status = paused
    ? t.paused
    : { idle: t.pull, showing: t.watch, input: t.turn, success: t.success, over: t.over }[phase];
  const cordHint = phase === 'idle' || phase === 'over' ? null : paused ? t.resume : t.pause;
  const size = layout.radius * 2.56;

  return (
    <main className={`game ${webgl ? 'webgl' : 'flat'}`}>
      <canvas ref={canvasRef} className="wall" aria-hidden="true" />

      <div className="lamps">
        {layout.lamps.map(({ x, y }, i) => (
          <button
            key={i}
            ref={(el) => (lampRefs.current[i] = el)}
            type="button"
            className="lamp"
            aria-label={`${t.lamp} ${i + 1}`}
            data-lit={showLit === i || undefined}
            style={{ left: x - size / 2, top: y - size / 2, width: size, height: size, '--color': LAMP_COLORS[i] }}
            onPointerDown={(e) => e.button === 0 && press(i)}
            onClick={(e) => e.detail === 0 && press(i)}
          />
        ))}
      </div>

      <PullCord x={cord.x} length={cord.length} label={t.cord} onPull={pullCord} shadowOffset={shadowOffset} />
      {cordHint && (
        <p className="cord-hint" style={{ top: cord.length + 32, left: Math.max(4, cord.x - 45) }}>{cordHint}</p>
      )}

      <header className="hud">
        <div className="status" aria-live="polite">
          <p className={phase === 'idle' ? 'pulse' : undefined}>{status}</p>
          <div className="progress" aria-hidden="true">
            {(phase === 'showing' || phase === 'input') &&
              sequence.map((_, i) => {
                const done = phase === 'input' ? i < step : i < step || (i === step && showLit !== null);
                return <i key={i} className={done ? 'done' : undefined} />;
              })}
          </div>
        </div>
        <dl className="scores">
          <div><dt>{t.score}</dt><dd data-testid="score">{score}</dd></div>
          <div><dt>{t.best}</dt><dd>{best}</dd></div>
        </dl>
      </header>

      {showCard && (
        <div className="overlay">
          <div className="card" role="dialog" aria-labelledby="over-title" data-wrong={wrong}>
            <h2 id="over-title">{t.over}</h2>
            <p>{record ? t.record : t.finalScore}</p>
            <strong>{score}</strong>
            <button type="button" autoFocus onClick={() => {
              unlockAudio();
              playSwitch({ volume: 1.4 });
              dispatch({ type: 'reset' });
            }}>
              {t.restart}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
