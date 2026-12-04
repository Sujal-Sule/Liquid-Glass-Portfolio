import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useCommandPalette } from '../context/CommandPaletteContext';
import { usePreloader } from '../context/PreloaderContext';
import { gsap } from '../lib/gsapSetup';
import SujalAIGlyph from './SujalAIGlyph';

export default function CommandTrigger() {
  const { openPalette } = useCommandPalette();
  const { isPreloaderDone } = usePreloader();
  const [shortcutLabel, setShortcutLabel] = useState<'⌘K' | 'CTRL K'>('⌘K');

  const buttonRef = useRef<HTMLButtonElement>(null);
  const glyphWrapRef = useRef<HTMLSpanElement>(null);
  const hasEnteredRef = useRef(false);

  useEffect(() => {
    const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
    setShortcutLabel(isMac ? '⌘K' : 'CTRL K');
  }, []);

  useLayoutEffect(() => {
    const btn = buttonRef.current;
    const glyphWrap = glyphWrapRef.current;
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
            if (glyphWrap) {
              gsap.fromTo(
                glyphWrap,
                { scale: 1, opacity: 0.85 },
                {
                  scale: 1.2,
                  opacity: 1,
                  duration: 0.5,
                  ease: 'sine.inOut',
                  yoyo: true,
                  repeat: 1,
                  clearProps: 'transform,opacity',
                },
              );
            }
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
      aria-label="Ask Sujal AI or open command palette"
      aria-keyshortcuts="Meta+K Control+K Slash"
      disabled={!isPreloaderDone}
      onClick={openPalette}
      className={`sound-toggle-glass relative h-12 px-3 sm:px-3.5 rounded-full flex items-center justify-center gap-2 pointer-events-auto cursor-pointer select-none ${
        !isPreloaderDone ? 'pointer-events-none opacity-0 invisible' : ''
      }`}
    >
      <span
        ref={glyphWrapRef}
        className="inline-flex items-center justify-center will-change-transform drop-shadow-[0_0_8px_rgba(20,184,166,0.45)]"
      >
        <SujalAIGlyph size={15} className="text-[#E2E8F0]" />
      </span>

      <span className="text-[11px] sm:text-xs font-body font-medium tracking-[0.02em] text-white/95 whitespace-nowrap sm:hidden">
        AI
      </span>
      <span className="hidden sm:inline text-xs font-body font-medium tracking-[0.02em] text-white/95 whitespace-nowrap">
        Ask AI
      </span>

      <kbd className="hidden sm:inline lg:hidden xl:inline font-mono text-[9.5px] tracking-[0.12em] uppercase text-white/65 bg-white/[0.06] border border-white/[0.1] rounded-md px-1.5 py-0.5 leading-none whitespace-nowrap">
        {shortcutLabel}
      </kbd>
    </button>
  );
}
