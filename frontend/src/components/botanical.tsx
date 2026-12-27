'use client';

import { useEffect, useRef, useState } from 'react';

// Petioles, leaf outlines and midribs share the same origin.
export function Leaf({ size, angle }: { size: number; angle: number }) {
  return (
    <g
      transform={`rotate(${angle}) scale(${size / 60})`}
      strokeWidth={Math.min(3, 67 / size)}
    >
      <path
        d="M0 0 Q5 -3 11 -3 C25 -16 44 -13 60 -5 C44 -5 32 10 11 -3"
        fill="currentColor"
        fillOpacity=".07"
      />
      <path d="M11 -3 Q30 -6 48 -5 M24 -4.5l6 -5M32 -5l6 3" strokeWidth=".85" />
    </g>
  );
}
export function Botanical() {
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
    const leaves = Array.from(
      svgEl.querySelectorAll<SVGGElement>('[data-bud]'),
    );
    leaves.forEach((el) => {
      const point = path.getPointAtLength(Number(el.dataset.bud) * length);
      el.setAttribute('transform', `translate(${point.x},${point.y})`);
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
  const rail = Math.min(w * 0.056, 85),
    x = w - rail;
  const y = j - t;
  const bend = Math.min(edge * 0.45, 118);
  const d = `M${w - edge * 1.12} ${t} C${w - edge + bend} ${t + y * 0.21} ${w - edge * 0.95} ${t + y * 0.64} ${x} ${j} C${x + rail * 0.6} ${j + (h - j) * 0.29} ${x - rail * 0.62} ${j + (h - j) * 0.69} ${x} ${h - 30}`;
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
          <path ref={stem} d={d} pathLength={1} strokeDasharray="1 1" />
          {Array.from(
            { length: Math.floor((h - t) / (w < 760 ? 37 : 78)) },
            (_, i) => {
              const u =
                ((i + 0.55) * 0.93) / Math.floor((h - t) / (w < 760 ? 37 : 78));
              const high = u < (y / (h - t)) * 0.71;
              const side = i % 2 === 0;
              const size =
                Math.min(high ? edge * 0.52 : rail * 0.88, high ? 98 : 68) *
                (i % 3 === 0 ? 0.84 : 1);
              return (
                <g key={i} data-bud={u}>
                  <g>
                    <Leaf
                      angle={side ? 36 + (i % 4) * 9 : 121 + (i % 5) * 7}
                      size={size}
                    />
                    <Leaf
                      angle={side ? 108 + (i % 3) * 9 : 65 - (i % 4) * 5}
                      size={size * 0.62}
                    />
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
