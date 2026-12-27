'use client';

import { useId, useEffect, useRef, useState } from 'react';

// Petioles, leaf outlines and midribs share the same origin.
export function Leaf({
  size,
  angle,
  variant = 0,
}: {
  size: number;
  angle: number;
  variant?: number;
}) {
  const shapes = [
    ['M7 0 C19 -10 26 -21 59 -13 C48 -10 32 14 7 0Z', 'M0 0 Q26 0 49 -11'],
    ['M7 0 C25 -17 39 -4 60 3 Q25 19 7 0Z', 'M0 0 Q24 -2 51 3'],
    ['M7 0 C20 -3 32 -23 57 -19 C40 -10 36 8 7 0Z', 'M0 0 Q26 0 47 -15'],
    ['M7 0 Q21 -11 40 -3 Q54 3 59 0 C41 16 20 9 7 0Z', 'M0 0 Q24 -1 49 3'],
  ];
  const [blade, vein] = shapes[variant % 4];
  return (
    <g
      transform={`rotate(${angle}) scale(${size / 60})`}
      strokeWidth={Math.min(5, 80 / size)}
    >
      <path
        d={blade}
        fill={variant % 3 ? '#bb7656' : '#92745e'}
        fillOpacity={0.11 + (variant % 4) * 0.046}
      />
      <path d={vein} strokeOpacity=".85" />
    </g>
  );
}
const directions = [1, -1, -1, 1, -1, 1, 1];
function Shoot({ index, scale }: { index: number; scale: number }) {
  const mirror = directions[index % 7];
  const length = [57, 44, 69, 51, 63][index % 5];
  return (
    <g
      transform={`scale(${mirror * scale},${scale}) rotate(${[5, 16, -6, 10, -2][index % 5]})`}
      strokeWidth="1.7"
    >
      <path
        d="M0 0 C8 17 32 21 39 53 Q30 27 13 19 Q4 13 0 0"
        fill="currentColor"
        strokeWidth=".6"
      />
      <g transform="translate(39,53)">
        <Leaf size={length} angle={64 + (index % 3) * 7} variant={index} />
      </g>
      <g transform="translate(19.875,20.875)">
        <Leaf
          size={length * 0.86}
          angle={index % 2 ? 12 : 24}
          variant={index + 1}
        />
      </g>
      {index % 3 !== 1 && (
        <g transform="translate(30.52,33.47)">
          <Leaf size={length * 0.72} angle={105} variant={index + 2} />
        </g>
      )}
    </g>
  );
}
export function Botanical() {
  const mask = useId();
  const svg = useRef<SVGSVGElement>(null);
  const stem = useRef<SVGPathElement>(null);
  const [box, setBox] = useState({
    width: 0,
    height: 0,
    top: 0,
    edge: 0,
    join: 0,
  });
  useEffect(() => {
    const root = svg.current!.parentElement!;
    const photo = root.querySelector('.portrait')!;
    const services = root.querySelector('.moments')!;
    function fit() {
      const r = root.getBoundingClientRect(),
        p = photo.getBoundingClientRect(),
        s = services.getBoundingClientRect();
      setBox({
        width: r.width,
        height: r.height,
        top: p.top - r.top + p.height * 0.12,
        edge: r.right - p.right,
        join: s.top - r.top,
      });
    }
    const observer = new ResizeObserver(fit);
    [root, photo, services].forEach((e) => observer.observe(e));
    fit();
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const svgEl = svg.current!,
      path = stem.current;
    if (!path) return;
    const length = path.getTotalLength();
    const borders = [[], []] as string[][];
    for (let i = 0; i <= 240; i++) {
      const t = i / 240,
        p = path.getPointAtLength(t * length);
      const radius =
        (box.width < 600 ? 1.03 : 1.42) *
        (1 - 0.63 * t + 0.14 * Math.sin(t * 25));
      borders[0].push(p.x - radius + ',' + p.y);
      borders[1].unshift(p.x + radius + ',' + p.y);
    }
    svgEl
      .querySelector('[data-stalk]')!
      .setAttribute('d', 'M' + borders.flat().join(' L') + 'Z');
    const leaves = Array.from(
      svgEl.querySelectorAll<SVGGElement>('[data-bud]'),
    );
    leaves.forEach((el) => {
      const point = path.getPointAtLength(Number(el.dataset.bud) * length);
      // Limit each shoot to its own margin, including the curve of the stem.
      const left = el.dataset.left === 'true';
      const room = left
        ? point.x -
          box.width +
          (point.y < box.join ? box.edge : box.width * 0.105)
        : box.width - point.x;
      const fit = Math.max(
        0.1,
        Math.min(1, (room - 3) / (Number(el.dataset.scale) * 90)),
      );
      el.setAttribute(
        'transform',
        `translate(${point.x},${point.y}) scale(${fit},1)`,
      );
    });
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    function paint() {
      frame = 0;
      const r = svgEl.getBoundingClientRect();
      const progress = reduce.matches
        ? 1
        : Math.max(
            0,
            Math.min(
              1,
              (innerHeight * 0.91 - r.top - box.top) /
                Math.max(1, r.height - box.top - innerHeight * 0.09),
            ),
          );
      path!.style.strokeDashoffset = String(1 - progress);
      leaves.forEach((el) => {
        const growth = Math.min(
          1,
          Math.max(0, (progress - Number(el.dataset.bud)) * 17),
        );
        el.firstElementChild!.setAttribute('transform', `scale(${growth})`);
      });
      svgEl.style.visibility = 'visible';
    }
    function update() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    paint();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    reduce.addEventListener('change', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      reduce.removeEventListener('change', update);
      cancelAnimationFrame(frame);
    };
  }, [box]);
  const { width: w, height: h, top: t, edge, join: j } = box;
  const rail = Math.min(w * 0.052, 92),
    x = w - rail;
  const y = j - t;
  const bend = Math.min(edge * 0.61, 175);
  const d = `M${w - edge * 1.05} ${t} C${w - edge + bend} ${t + y * 0.21} ${w - edge * 0.84} ${t + y * 0.64} ${x} ${j} C${x + rail * 0.56} ${j + (h - j) * 0.29} ${x - rail * 0.64} ${j + (h - j) * 0.69} ${x} ${h - 42}`;
  return (
    <svg
      ref={svg}
      aria-hidden
      className="botanical"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.35}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {w > 0 && (
        <>
          <defs>
            <mask
              id={mask}
              maskUnits="userSpaceOnUse"
              x="0"
              y="0"
              width={w}
              height={h}
            >
              <path
                ref={stem}
                d={d}
                pathLength={1}
                stroke="white"
                strokeWidth="8"
                strokeDasharray="1 1"
              />
            </mask>
          </defs>
          <path
            data-stalk=""
            fill="currentColor"
            stroke="none"
            mask={`url(#${mask})`}
          />
          {Array.from(
            { length: Math.ceil((h - t) / (w < 760 ? 53 : 95)) },
            (_, i) => {
              const u =
                ((i + 0.34 + 0.13 * Math.sin(i * 4)) * 0.943) /
                Math.ceil((h - t) / (w < 760 ? 53 : 95));
              const high = u < (y / (h - t)) * 0.72;
              const scale =
                Math.min(
                  high ? edge * 0.004 : rail * 0.012,
                  high ? 1.14 : 0.84,
                ) *
                (1 + 0.09 * Math.cos(i * 7));
              return (
                <g
                  key={i}
                  data-bud={u}
                  data-left={directions[i % 7] < 0}
                  data-scale={scale}
                >
                  <g>
                    <Shoot index={i} scale={scale} />
                  </g>
                </g>
              );
            },
          )}
        </>
      )}
    </svg>
  );
}
