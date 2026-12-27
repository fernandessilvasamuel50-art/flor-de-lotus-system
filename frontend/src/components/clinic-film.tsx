'use client';
import { useRef, useState, useEffect } from 'react';
import { Play, Pause } from 'lucide-react';
export function ClinicFilm() {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const el = video.current!;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    function sync() {
      el.muted = true;
      if (reduce.matches) el.pause();
      else void el.play().catch(() => setPlaying(false));
    }
    sync();
    reduce.addEventListener('change', sync);
    return () => reduce.removeEventListener('change', sync);
  }, []);
  return (
    <div className="aboutLogo">
      <video
        ref={video}
        muted
        playsInline
        loop
        preload="metadata"
        poster="/gabinete.png"
        aria-label="Visita ao gabinete da Sublime Pés em Albufeira"
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setFailed(true)}
        src="/gabinete.mp4"
      />
      {failed ? (
        <a className="filmToggle" href="/gabinete.mp4">
          Abrir vídeo
        </a>
      ) : (
        <button
          type="button"
          className="filmToggle"
          onClick={() => {
            const el = video.current!;
            if (el.paused)
              void el.play().catch(() => {
                el.controls = true;
              });
            else el.pause();
          }}
        >
          {playing ? <Pause size={16} /> : <Play size={16} />}
          {playing ? 'Pausar' : 'Reproduzir'}
        </button>
      )}
    </div>
  );
}
