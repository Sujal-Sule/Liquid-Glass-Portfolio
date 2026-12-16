import { useEffect, useState } from 'react';

export function usePostPaintReady(_delayMs = 0): boolean {
  const [ready, setReady] = useState(
    () => typeof window !== 'undefined' && window.scrollY > 40,
  );

  useEffect(() => {
    if (ready) return;

    let cancelled = false;

    const cleanup = () => {
      window.removeEventListener('scroll', finishNow);
      window.removeEventListener('wheel', finishNow);
      window.removeEventListener('touchstart', finishNow);
      window.removeEventListener('pointermove', finishNow);
      window.removeEventListener('keydown', finishNow);
      window.removeEventListener('sujal:nav-jump', finishNow);
    };

    function finishNow() {
      if (cancelled) return;
      cleanup();
      setReady(true);
    }

    window.addEventListener('scroll', finishNow, { passive: true, once: true });
    window.addEventListener('wheel', finishNow, { passive: true, once: true });
    window.addEventListener('touchstart', finishNow, { passive: true, once: true });
    window.addEventListener('pointermove', finishNow, { passive: true, once: true });
    window.addEventListener('keydown', finishNow, { passive: true, once: true });
    window.addEventListener('sujal:nav-jump', finishNow, { once: true });

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [ready]);

  return ready;
}
