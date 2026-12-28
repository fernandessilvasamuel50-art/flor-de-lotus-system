'use client';
import { useEffect, useRef } from 'react';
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
export function Botanical() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current!;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    function draw() {
      frame = 0;
      const box = el.getBoundingClientRect();
      const ratio = reduce.matches
        ? 1
        : Math.max(0, Math.min(1, (innerHeight * 0.93 - box.top) / box.height));
      el.style.setProperty('--concealed', (1 - ratio) * 100 + '%');
    }
    function update() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    const observer = new ResizeObserver(update);
    observer.observe(el);
    draw();
    window.addEventListener('scroll', update, { passive: true });
    reduce.addEventListener('change', update);
    return () => {
      window.removeEventListener('scroll', update);
      reduce.removeEventListener('change', update);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div ref={host} aria-hidden="true" className="oliveRail">
      <svg className="railSmall" viewBox="-8 -10 90 175">
        <g transform="translate(52 4) rotate(102)">
          <Piece name="ramo" width={131} />
          <Piece name="broto" x={28} y={-8} width={40} angle={-40} />
        </g>
      </svg>
      <svg className="railLarge" viewBox="0 0 185 800">
        <g transform="translate(113 3) rotate(98)">
          <Piece name="caule" width={240} />
          <Piece name="raminho" x={66} y={-15} width={85} angle={47} />
          <Piece name="broto" x={116} y={2} width={65} angle={-49} />
          <Piece name="folha" x={155} y={12} width={72} angle={41} />
          <g transform="translate(236 -29) rotate(8)">
            <Piece name="bifurcacao" width={174} />
            <Piece name="ramo" x={155} y={-46} width={96} angle={-28} />
            <Piece name="broto" x={91} y={-25} width={45} angle={36} />
            <g transform="translate(171 -3) rotate(-20)">
              <Piece name="caule" width={191} flip />
              <Piece name="raminho" x={45} y={13} width={75} angle={43} />
              <Piece name="folha" x={130} y={-11} width={83} angle={-48} />
              <g transform="translate(188 24) rotate(10)">
                <Piece name="ramo" width={147} />
                <Piece name="raminho" x={72} y={-13} width={74} angle={49} />
                <Piece name="broto" x={45} y={-19} width={46} angle={-40} />
              </g>
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
