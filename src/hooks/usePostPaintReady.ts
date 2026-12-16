import { useEffect, useState } from 'react';

export function usePostPaintReady(delayMs = 0): boolean {
  const [ready, setReady] = useState(
    () => typeof window !== 'undefined' && window.scrollY > 40,
  );

  useEffect(() => {
    if (ready) return;

    let cancelled = false;
    let rafId: number | null = null;
    let timerId: number | null = null;
    let idleId: number | null = null;

    const cleanup = () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (timerId !== null) window.clearTimeout(timerId);
      if (idleId !== null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
      window.removeEventListener('wheel', finishNow);
      window.removeEventListener('touchstart', finishNow);
      window.removeEventListener('scroll', finishNow);
      window.removeEventListener('sujal:nav-jump', finishNow);
    };

    function finishNow() {
      if (cancelled) return;
      cleanup();
      setReady(true);
    }

    window.addEventListener('wheel', finishNow, { passive: true, once: true });
    window.addEventListener('touchstart', finishNow, { passive: true, once: true });
    window.addEventListener('scroll', finishNow, { passive: true, once: true });
    window.addEventListener('sujal:nav-jump', finishNow, { once: true });

    const effectiveDelay = 1950 + Math.min(delayMs * 2, 900);

    rafId = window.requestAnimationFrame(() => {
      timerId = window.setTimeout(() => {
        if (cancelled) return;
        if (typeof window.requestIdleCallback === 'function') {
          idleId = window.requestIdleCallback(finishNow, { timeout: 600 });
        } else {
          finishNow();
        }
      }, effectiveDelay);
    });

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [ready, delayMs]);

  return ready;
}
