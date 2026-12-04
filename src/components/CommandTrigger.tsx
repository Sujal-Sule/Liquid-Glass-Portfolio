import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { useCommandPalette } from '../context/CommandPaletteContext';
import { usePreloader } from '../context/PreloaderContext';
import { gsap } from '../lib/gsapSetup';

export default function CommandTrigger() {
  const { openPalette } = useCommandPalette();
  const { isPreloaderDone } = usePreloader();
  const [shortcutLabel, setShortcutLabel] = useState<'⌘K' | 'Ctrl K'>('⌘K');

  const buttonRef = useRef<HTMLButtonElement>(null);
  const hasEnteredRef = useRef(false);

  useEffect(() => {
    const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
    setShortcutLabel(isMac ? '⌘K' : 'Ctrl K');
  }, []);

  useLayoutEffect(() => {
    const btn = buttonRef.current;
    if (!btn) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      gsap.set(btn, { y: 0, autoAlpha: 1, clearProps: 'transform,opacity,visibility' });
      return;
    }

    if (!isPreloaderDone) {
      gsap.set(btn, { y: -18, autoAlpha: 0 });
      return;
    }

    if (hasEnteredRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        btn,
        { y: -18, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: 0.75,
          delay: 0.12,
          ease: 'power3.out',
          clearProps: 'transform',
          onComplete: () => {
            hasEnteredRef.current = true;
          },
        },
      );
    }, btn);

    return () => ctx.revert();
  }, [isPreloaderDone]);

  return (
    <button
      ref={buttonRef}
      type="button"
      data-cursor="pointer"
      aria-label="Open command palette"
      aria-keyshortcuts="Meta+K Control+K Slash"
      disabled={!isPreloaderDone}
      onClick={openPalette}
      className={`sound-toggle-glass relative h-12 w-12 sm:w-auto sm:px-3.5 rounded-full flex items-center justify-center gap-2 pointer-events-auto cursor-pointer select-none ${
        !isPreloaderDone ? 'pointer-events-none opacity-0 invisible' : ''
      }`}
    >
      <Search className="w-3.5 h-3.5 text-white/75 shrink-0" />
      <kbd className="hidden sm:inline font-mono text-[10px] tracking-[0.12em] uppercase text-white/75 leading-none">
        {shortcutLabel}
      </kbd>
    </button>
  );
}
