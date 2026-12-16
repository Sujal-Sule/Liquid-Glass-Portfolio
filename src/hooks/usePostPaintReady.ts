import { useEffect, useState } from 'react';
import { scheduleChunkedWork } from '../lib/gsapSetup';

export function usePostPaintReady(delayMs = 0): boolean {
  const [ready, setReady] = useState(
    () => typeof window !== 'undefined' && window.scrollY > 40,
  );

  useEffect(() => {
    if (ready) return;

    let cancelled = false;
    let rafId: number | null = null;
    let rafId2: number | null = null;
    let timerId: number | null = null;

    const cleanup = () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (rafId2 !== null) window.cancelAnimationFrame(rafId2);
      if (timerId !== null) window.clearTimeout(timerId);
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

    function finishChunked() {
      if (cancelled) return;
      scheduleChunkedWork(() => {
        if (cancelled) return;
        cleanup();
        setReady(true);
      }, () => cancelled);
    }

    window.addEventListener('wheel', finishNow, { passive: true, once: true });
    window.addEventListener('touchstart', finishNow, { passive: true, once: true });
    window.addEventListener('scroll', finishNow, { passive: true, once: true });
    window.addEventListener('sujal:nav-jump', finishNow, { once: true });

    const effectiveDelay = Math.max(950, delayMs * 3);

    rafId = window.requestAnimationFrame(() => {
      rafId2 = window.requestAnimationFrame(() => {
        timerId = window.setTimeout(finishChunked, effectiveDelay);
      });
    });

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [ready, delayMs]);

  return ready;
}
