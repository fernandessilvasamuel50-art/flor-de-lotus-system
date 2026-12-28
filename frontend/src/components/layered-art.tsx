'use client';
import { useEffect, useRef } from 'react';
import { Illustration } from './illustration';

export function LayeredArt({ kind }: { kind: string }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = host.current!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const touch = matchMedia('(hover: none), (pointer: coarse)');
    const layers = Array.from(root.querySelectorAll('img[data-layer]'));
    let pending = false,
      active = true;
    async function play() {
      if (
        !active ||
        pending ||
        reduced.matches ||
        root.classList.contains('moving')
      )
        return;
      pending = true;
      try {
        await Promise.all(
          layers.map((node) => (node as HTMLImageElement).decode()),
        );
        if (active && !reduced.matches) root.classList.add('moving');
      } catch {
        /* The source painting remains visible if a layer fails to load. */
      } finally {
        pending = false;
      }
    }
    function reset() {
      root.classList.remove('moving');
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].intersectionRatio >= 0.6 && touch.matches) {
          observer.disconnect();
          void play();
        }
      },
      { threshold: 0.6 },
    );
    observer.observe(root);
    root.addEventListener('pointerenter', hover);
    function hover(e: PointerEvent) {
      if (e.pointerType === 'mouse') void play();
    }
    root.addEventListener('click', play);
    reduced.addEventListener('change', reset);
    return () => {
      active = false;
      observer.disconnect();
      root.removeEventListener('pointerenter', hover);
      root.removeEventListener('click', play);
      reduced.removeEventListener('change', reset);
    };
  }, []);
  return (
    <div
      ref={host}
      className={'art ' + kind}
      aria-hidden
      onAnimationEnd={(e) => {
        if ((e.target as HTMLElement).dataset.layer === '0')
          host.current?.classList.remove('moving');
      }}
    >
      {kind === 'spa' && <span className="ripples" />}
      <Illustration kind={kind} full />
      {['base', '0', ...(kind === 'spa' ? ['1', '2'] : [])].map((id) => (
        // Raw lossless alpha masks must share the same pixel grid.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={id}
          alt=""
          loading="lazy"
          width="640"
          height="640"
          data-layer={id}
          src={`/servicos/camadas/${kind}-${id}.webp`}
        />
      ))}
    </div>
  );
}
