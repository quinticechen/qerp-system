import { useEffect, useRef, useState } from 'react';

const prefersStillPage = (): boolean =>
  typeof IntersectionObserver === 'undefined' || (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);

/** Turns true once, when the element scrolls into view. True from the start for people who prefer no motion. */
export const useReveal = <T extends HTMLElement>(threshold = 0.3) => {
  const ref = useRef<T>(null);
  const [still] = useState(prefersStillPage);
  const [revealed, setRevealed] = useState(still);

  useEffect(() => {
    if (revealed || !ref.current) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setRevealed(true), { threshold });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [revealed, threshold]);

  return { ref, revealed, still };
};

/** Counts from 0 to `last`, one step per `interval` ms, once `playing`. Starts at the end without motion. */
export const useStages = (last: number, playing: boolean, still: boolean, interval: number): number => {
  const [stage, setStage] = useState(still ? last : 0);

  useEffect(() => {
    if (!playing || stage >= last) return;
    const timer = window.setTimeout(() => setStage(stage + 1), interval);
    return () => window.clearTimeout(timer);
  }, [playing, stage, last, interval]);

  return stage;
};
