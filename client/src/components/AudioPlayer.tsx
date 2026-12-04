import { useEffect, useRef, useState } from 'react';

type Props = {
  src: string;
  stages: number[]; // seconds unlocked per attempt
  unlockedSec: number; // playback stops here
  full: boolean; // round over: allow the whole clip
};

export function AudioPlayer({ src, stages, unlockedSec, full }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const frameRef = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const limitSec = full && duration ? duration : unlockedSec;
  const scaleSec = full && duration ? duration : stages[stages.length - 1];
  const ticks = full ? [] : stages.slice(0, -1);

  const stop = () => {
    cancelAnimationFrame(frameRef.current);
    audioRef.current?.pause();
    setPlaying(false);
  };

  useEffect(() => {
    stop();
    setTime(0);
    return stop;
  }, [src]);

  const play = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    setTime(0);
    await audio.play();
    setPlaying(true);
    const tick = () => {
      const t = audio.currentTime;
      if (t >= limitSec || audio.ended) {
        setTime(Math.min(t, limitSec));
        stop();
        return;
      }
      setTime(t);
      frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
  };

  const pct = (s: number) => `${Math.min(100, (s / scaleSec) * 100)}%`;

  return (
    <div className="flex items-center gap-4">
      <audio
        ref={audioRef}
        src={src}
        preload="auto"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
      />
      <button
        onClick={playing ? stop : play}
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-xl text-slate-950 hover:bg-emerald-400"
        aria-label={playing ? 'Stop' : 'Play'}
      >
        {playing ? '■' : '▶'}
      </button>
      <div className="flex-1">
        <div className="relative h-3 overflow-hidden rounded-full bg-slate-800">
          <div className="absolute inset-y-0 left-0 bg-slate-600" style={{ width: pct(limitSec) }} />
          <div className="absolute inset-y-0 left-0 bg-emerald-400" style={{ width: pct(time) }} />
          {ticks.map((t) => (
            <div key={t} className="absolute inset-y-0 w-px bg-slate-950" style={{ left: pct(t) }} />
          ))}
        </div>
        <div className="mt-1 text-right text-xs text-slate-400 tabular-nums">
          {time.toFixed(1)}s / {limitSec.toFixed(limitSec % 1 ? 1 : 0)}s
        </div>
      </div>
    </div>
  );
}
