import { useEffect, useRef } from 'react';
import { playPullCord, unlockAudio } from '../audio/switchAudio';

const POINTS = 16;
const THRESHOLD = 55;
const MAX_STRETCH = 90;

/** Cordinha com física (integração de Verlet), que projeta sombra na parede. */
export default function PullCord({ x, length, label, onPull, shadowOffset }) {
  const rope = useRef(null);
  const shadow = useRef(null);
  const knob = useRef(null);
  const handle = useRef(null);
  const sim = useRef({ points: [], drag: null });
  const props = useRef({});
  props.current = { x, length, onPull, shadowOffset };

  useEffect(() => {
    const state = sim.current;
    state.points = Array.from({ length: POINTS }, (_, i) => {
      const px = props.current.x + i * 0.9; // começa levemente inclinada para balançar
      const py = -8 + (i * props.current.length) / (POINTS - 1);
      return { x: px, y: py, ox: px, oy: py };
    });
    let frame;

    const tick = () => {
      const { x, length, shadowOffset } = props.current;
      const { points, drag } = state;
      const end = points[POINTS - 1];
      let segment = length / (POINTS - 1);

      for (let i = 1; i < POINTS; i++) {
        const p = points[i];
        const vx = (p.x - p.ox) * 0.975;
        const vy = (p.y - p.oy) * 0.975;
        p.ox = p.x;
        p.oy = p.y;
        p.x += vx;
        p.y += vy + 0.55;
      }
      if (drag) {
        end.x = drag.x;
        end.y = drag.y;
        segment = Math.max(segment, Math.hypot(drag.x - x, drag.y + 8) / (POINTS - 1));
      }
      for (let k = 0; k < 24; k++) {
        points[0].x = x;
        points[0].y = -8;
        for (let i = 0; i < POINTS - 1; i++) {
          const a = points[i];
          const b = points[i + 1];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 1;
          const diff = (dist - segment) / dist;
          const wa = i === 0 ? 0 : 0.5;
          const wb = drag && i === POINTS - 2 ? 0 : 1 - wa;
          a.x += dx * diff * wa;
          a.y += dy * diff * wa;
          b.x -= dx * diff * wb;
          b.y -= dy * diff * wb;
        }
      }

      const d = points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');
      const prev = points[POINTS - 3];
      const angle = (-Math.atan2(end.x - prev.x, end.y - prev.y) * 180) / Math.PI;
      rope.current.querySelectorAll('path:not(.cord-brass)').forEach((path) => path.setAttribute('d', d));
      knob.current.setAttribute('transform', `translate(${end.x} ${end.y}) rotate(${angle})`);
      handle.current.style.transform = `translate(${end.x - 28}px, ${end.y - 12}px)`;
      const [sx, sy] = shadowOffset();
      shadow.current.setAttribute('d', d);
      shadow.current.setAttribute('transform', `translate(${sx} ${sy})`);

      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const pull = () => {
    unlockAudio();
    playPullCord();
    props.current.onPull();
  };

  const down = (event) => {
    unlockAudio();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const end = sim.current.points[POINTS - 1];
    sim.current.drag = {
      x: end.x,
      y: end.y,
      dx: end.x - event.clientX,
      dy: end.y - event.clientY,
      fired: false,
    };
  };

  const move = (event) => {
    const { drag } = sim.current;
    if (!drag) return;
    const rest = -8 + props.current.length;
    drag.x = event.clientX + drag.dx;
    drag.y = Math.min(event.clientY + drag.dy, rest + MAX_STRETCH);
    if (!drag.fired && drag.y - rest >= THRESHOLD) {
      drag.fired = true;
      pull();
    }
  };

  const release = () => {
    sim.current.drag = null;
  };

  // teclado e leitores de tela disparam "click" sem arrastar
  const click = (event) => {
    if (event.detail !== 0) return;
    sim.current.points[POINTS - 1].oy -= 26;
    pull();
  };

  return (
    <div className="cord">
      <svg ref={rope} aria-hidden="true">
        <path ref={shadow} className="cord-shadow" />
        <path className="cord-core" />
        <path className="cord-twist" />
        <g ref={knob}>
          <circle cy="0" r="6" className="cord-brass" />
          <path className="cord-brass" d="M-4 4 C-5 12 -13 20 -11 30 C-9 38 9 38 11 30 C13 20 5 12 4 4 Z" />
          <ellipse cx="-4" cy="25" rx="2.2" ry="6" fill="#fffaf0" opacity=".75" />
        </g>
        <defs>
          <linearGradient id="brass" x1="0" x2="1">
            <stop offset="0" stopColor="#fff0cf" />
            <stop offset=".45" stopColor="#cfae78" />
            <stop offset="1" stopColor="#8a6c46" />
          </linearGradient>
        </defs>
      </svg>
      <button
        ref={handle}
        type="button"
        className="cord-handle"
        aria-label={label}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onClick={click}
      />
    </div>
  );
}
