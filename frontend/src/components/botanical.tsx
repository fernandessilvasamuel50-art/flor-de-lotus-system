const pieces = {
  caule: [652, 137, 90],
  bifurcacao: [546, 179, 151],
  folha: [551, 193, 133],
  broto: [516, 113, 78],
  raminho: [426, 300, 180],
  ramo: [622, 290, 190],
} as const;
// Coordinates locate the petiole in each transparent, trimmed image.
function Piece({
  name,
  x = 0,
  y = 0,
  width,
  angle = 0,
  flip = false,
}: {
  name: keyof typeof pieces;
  x?: number;
  y?: number;
  width: number;
  angle?: number;
  flip?: boolean;
}) {
  const [w, h, base] = pieces[name];
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${angle}) scale(${width / w} ${((flip ? -1 : 1) * width) / w})`}
    >
      <g
        className={
          name === 'caule' || name === 'bifurcacao' ? 'wood' : 'foliage'
        }
      >
        <image
          href={'/botanica/' + name + '.webp'}
          x="-4"
          y={-base}
          width={w}
          height={h}
        />
      </g>
    </g>
  );
}
export function OliveSpray() {
  return (
    <svg className="oliveSpray" aria-hidden="true" viewBox="-9 -104 440 175">
      <Piece name="caule" width={235} />
      <Piece name="folha" x={40} y={-15} width={78} angle={-56} />
      <Piece name="raminho" x={111} y={-4} width={113} angle={23} />
      <Piece name="broto" x={158} y={13} width={54} angle={-43} />
      <Piece name="bifurcacao" x={231} y={-28} width={105} angle={18} />
      <Piece name="ramo" x={322} y={-29} width={97} angle={-15} />
      <Piece name="folha" x={330} y={2} width={57} angle={21} />
    </svg>
  );
}
