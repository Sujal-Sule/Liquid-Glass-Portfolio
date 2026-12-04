import { useLayoutEffect, useRef } from 'react';
import { useSound } from '../context/SoundContext';
import { usePreloader } from '../context/PreloaderContext';
import { gsap } from '../lib/gsapSetup';

const WAVE_BARS = [
  { delay: '0s', duration: '1.05s' },
  { delay: '0.18s', duration: '0.88s' },
  { delay: '0.32s', duration: '1.16s' },
  { delay: '0.1s', duration: '0.94s' },
];

export default function SoundToggle() {
  const { isSoundEnabled, toggleSound } = useSound();
  const { isPreloaderDone } = usePreloader();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const hasEnteredRef = useRef(false);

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
          delay: 0.14,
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
      data-sound-toggle=""
      aria-pressed={isSoundEnabled}
      aria-label="Toggle studio sound effects"
      disabled={!isPreloaderDone}
      onClick={() => void toggleSound()}
      className={`sound-toggle-glass ${
        isSoundEnabled ? 'sound-toggle-glass--active' : ''
      } relative h-12 w-12 xl:w-auto xl:px-4 rounded-full flex items-center justify-center gap-2.5 pointer-events-auto cursor-pointer select-none ${
        !isPreloaderDone ? 'pointer-events-none opacity-0 invisible' : ''
      }`}
    >
      <span
        aria-hidden="true"
        className="flex items-center justify-center gap-[3px] h-4 w-4"
      >
        {WAVE_BARS.map((bar, index) => (
          <span
            key={index}
            className={`sound-wave-bar w-[1.75px] rounded-full transition-colors duration-300 ${
              isSoundEnabled
                ? 'sound-wave-bar--active h-[14px] bg-[#99F6E4]'
                : 'h-[3px] bg-white/45'
            }`}
            style={
              isSoundEnabled
                ? {
                    animationDelay: bar.delay,
                    animationDuration: bar.duration,
                  }
                : undefined
            }
          />
        ))}
      </span>
      <span
        className={`hidden xl:inline font-mono text-[10px] tracking-[0.2em] uppercase transition-colors duration-300 ${
          isSoundEnabled ? 'text-white' : 'text-white/65'
        }`}
      >
        SOUND
      </span>
    </button>
  );
}
