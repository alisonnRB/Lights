import { useEffect, useRef, useState } from 'react';
import { createRenderer } from './renderer';
import { setHum } from '../audio/switchAudio';
import { LAMP_COLORS, LAMP_COUNT } from '../game/rules';

/**
 * Um único loop de animação: aproxima cada lâmpada do alvo (acende e apaga
 * suavemente), desenha a cena e atualiza o CSS das lâmpadas.
 */
export function useLightLoop({ canvasRef, lampRefs, layout, getTarget, levelsRef }) {
  const [webgl, setWebgl] = useState(true);
  const latest = useRef({ layout, getTarget });
  latest.current = { layout, getTarget };

  useEffect(() => {
    const canvas = canvasRef.current;
    let renderer = createRenderer(canvas, LAMP_COLORS);
    setWebgl(Boolean(renderer));

    const levels = levelsRef.current;
    let frame;
    let last = performance.now();
    let average = 16;
    let quality = 1;
    let tunedAt = last;

    const tick = (now) => {
      const elapsed = Math.min(now - last, 100);
      last = now;
      const { layout, getTarget } = latest.current;
      let total = 0;

      for (let i = 0; i < LAMP_COUNT; i++) {
        const target = getTarget(i, now);
        const tau = target > levels[i] ? 65 : 190;
        levels[i] += (target - levels[i]) * (1 - Math.exp(-elapsed / tau));
        total += levels[i];
        lampRefs.current[i]?.style.setProperty('--on', levels[i].toFixed(3));
      }
      setHum(total);

      // reduz a resolução se a placa de vídeo não acompanhar
      average += (elapsed - average) * 0.05;
      if (now - tunedAt > 1500 && average > 24 && quality > 0.5) {
        quality -= 0.15;
        tunedAt = now;
      }
      renderer?.draw({
        layout,
        levels,
        width: window.innerWidth,
        height: window.innerHeight,
        // limita o total de pixels para telas grandes continuarem fluidas
        scale:
          Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(2.4e6 / (window.innerWidth * window.innerHeight))) *
          quality,
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    const lost = (event) => {
      event.preventDefault();
      renderer = null;
      setWebgl(false);
    };
    const restored = () => {
      renderer = createRenderer(canvas, LAMP_COLORS);
      setWebgl(Boolean(renderer));
    };
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', restored);

    return () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      setHum(0);
    };
  }, [canvasRef, lampRefs, levelsRef]);

  return webgl;
}
