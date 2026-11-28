import { useEffect, useRef, useState } from 'react';

/** Runs the latest `update` once on mount, then at most once per animation frame on scroll and resize. */
export function useScrollFrame(update) {
  const latest = useRef(update);
  latest.current = update;
  useEffect(() => {
    let raf = 0;
    const run = () => { raf = 0; latest.current(); };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(run); };
    run();
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule);
    return () => { removeEventListener('scroll', schedule); removeEventListener('resize', schedule); cancelAnimationFrame(raf); };
  }, []);
}

/** Writes 0..1 scroll progress of `ref` through the viewport to its `--p` CSS variable (no re-render). */
export function useScrollProgress(ref) {
  useScrollFrame(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const vh = innerHeight;
    el.style.setProperty('--p', Math.min(1, Math.max(0, (vh * 0.6 - r.top) / (r.height + vh * 0.2))).toFixed(4));
  });
}

/**
 * Fills `barRef` (scaleX) with page scroll progress and returns the id of the last section
 * whose top has passed `line` (fraction of viewport height). `onProgress(p)` runs each update.
 */
export function useScrollSpy(ids, line, barRef, onProgress) {
  const [active, setActive] = useState('');
  useScrollFrame(() => {
    const h = document.documentElement.scrollHeight - innerHeight;
    const p = h > 0 ? scrollY / h : 0;
    if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
    onProgress?.(p);
    let cur = '';
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top < innerHeight * line) cur = id;
    }
    setActive(cur);
  });
  return active;
}
