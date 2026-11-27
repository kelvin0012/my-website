import { useEffect, useState } from 'react';

/**
 * Fills `barRef` (scaleX) with page scroll progress and returns the id of the last section
 * whose top has passed `line` (fraction of viewport height). `onProgress(p)` runs each update.
 * Pass module-level `ids` and a stable `onProgress`, or the listener re-binds every render.
 */
export function useScrollSpy(ids, line, barRef, onProgress) {
  const [active, setActive] = useState('');
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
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
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    addEventListener('scroll', onScroll, { passive: true });
    return () => { removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, [ids, line, barRef, onProgress]);
  return active;
}
