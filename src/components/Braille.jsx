const DOTS = { h: [1, 2, 5], e: [1, 5], l: [1, 2, 3], o: [1, 3, 5], w: [2, 4, 5, 6], r: [1, 2, 3, 5], d: [1, 4, 5], ' ': [] };
const GRID_ORDER = [1, 4, 2, 5, 3, 6];

export default function Braille({ text }) {
  return (
    <span className="braille" aria-hidden="true">
      {[...text].map((letter, i) => (
        <span className="braille-cell" key={i}>
          {GRID_ORDER.map((dot) => (
            <i key={dot} className={DOTS[letter]?.includes(dot) ? 'raised' : undefined} />
          ))}
        </span>
      ))}
    </span>
  );
}
