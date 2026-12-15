import { useEffect, useState } from 'react';

export function usePostPaintReady(delayMs = 0): boolean {
  const [ready, setReady] = useState(
    () => typeof window !== 'undefined' && window.scrollY > 120,
  );

  useEffect(() => {
    if (ready) return;

    let cancelled = false;
    let rafId: number | null = null;
    let rafId2: number | null = null;
    let timerId: number | null = null;
    let idleId: number | null = null;

    const cleanup = () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (rafId2 !== null) window.cancelAnimationFrame(rafId2);
      if (timerId !== null) window.clearTimeout(timerId);
      if (idleId !== null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
      window.removeEventListener('wheel', finish);
      window.removeEventListener('touchstart', finish);
      window.removeEventListener('scroll', finish);
      window.removeEventListener('sujal:nav-jump', finish);
    };

    function finish() {
      if (cancelled) return;
      cleanup();
      setReady(true);
    }

    window.addEventListener('wheel', finish, { passive: true, once: true });
    window.addEventListener('touchstart', finish, { passive: true, once: true });
    window.addEventListener('scroll', finish, { passive: true, once: true });
    window.addEventListener('sujal:nav-jump', finish, { once: true });

    rafId = window.requestAnimationFrame(() => {
      rafId2 = window.requestAnimationFrame(() => {
        const runIdle = () => {
          if (cancelled) return;
          if (typeof window.requestIdleCallback === 'function') {
            idleId = window.requestIdleCallback(finish, { timeout: 450 });
          } else {
            finish();
          }
        };

        if (delayMs > 0) {
          timerId = window.setTimeout(runIdle, delayMs);
        } else {
          runIdle();
        }
      });
    });

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [ready, delayMs]);

  return ready;
}
