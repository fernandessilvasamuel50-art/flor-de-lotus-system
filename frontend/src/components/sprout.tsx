import { Leaf } from './botanical';
export function Sprout() {
  return (
    <svg
      className="sprout"
      viewBox="0 0 116 58"
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 50Q53 48 92 16" />
      {[0.16, 0.29, 0.43, 0.55, 0.68, 0.8, 1].map((t, i) => (
        <g
          key={t}
          transform={`translate(${3 + 100 * t - 11 * t * t},${50 - 4 * t - 30 * t * t})`}
        >
          <Leaf
            size={i === 6 ? 21 : 31 - i}
            angle={i === 6 ? -33 : i % 2 ? 13 - i * 4 : -63 - i * 3}
          />
        </g>
      ))}
    </svg>
  );
}
