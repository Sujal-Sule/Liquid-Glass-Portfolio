import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import LiquidGlass from './LiquidGlass';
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
  const {
    isAmbientPlaying,
    toggleAmbient,
    ambientVolume,
    setAmbientVolume,
    isSfxEnabled,
    toggleSfx,
  } = useSound();
  const { isPreloaderDone } = usePreloader();

  const [mixerOpen, setMixerOpen] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);
  const hasEnteredRef = useRef(false);

  useLayoutEffect(() => {
    const pill = pillRef.current;
    if (!pill) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      gsap.set(pill, { y: 0, autoAlpha: 1, clearProps: 'transform,opacity,visibility' });
      return;
    }

    if (!isPreloaderDone) {
      gsap.set(pill, { y: -18, autoAlpha: 0 });
      return;
    }

    if (hasEnteredRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        pill,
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
    }, pill);

    return () => ctx.revert();
  }, [isPreloaderDone]);

  useEffect(() => {
    if (!mixerOpen) return;

    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && event.target instanceof Node && !rootRef.current.contains(event.target)) {
        setMixerOpen(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMixerOpen(false);
      }
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [mixerOpen]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  const canHoverDevice = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const handleMouseEnter = () => {
    if (!isPreloaderDone || !canHoverDevice()) return;
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setMixerOpen(true);
  };

  const handleMouseLeave = () => {
    if (!canHoverDevice()) return;
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      setMixerOpen(false);
    }, 180);
  };

  const volumePct = Math.round(ambientVolume * 100);

  return (
    <div
      ref={rootRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`relative ${!isPreloaderDone ? 'pointer-events-none' : 'pointer-events-auto'}`}
    >
      <div
        ref={pillRef}
        className={`sound-toggle-glass ${
          isAmbientPlaying ? 'sound-toggle-glass--active' : ''
        } relative h-12 rounded-full flex items-center select-none overflow-hidden ${
          !isPreloaderDone ? 'pointer-events-none opacity-0 invisible' : ''
        }`}
      >
        <button
          type="button"
          data-cursor="pointer"
          data-sound-toggle=""
          aria-pressed={isAmbientPlaying}
          aria-label="Toggle ambient background soundtrack"
          disabled={!isPreloaderDone}
          onClick={() => void toggleAmbient()}
          className="h-full pl-3.5 pr-2 xl:pl-4 xl:pr-2.5 flex items-center gap-2.5 cursor-pointer"
        >
          <span
            aria-hidden="true"
            className="flex items-center justify-center gap-[3px] h-4 w-4"
          >
            {WAVE_BARS.map((bar, index) => (
              <span
                key={index}
                className={`sound-wave-bar w-[1.75px] rounded-full transition-colors duration-300 ${
                  isAmbientPlaying
                    ? 'sound-wave-bar--active h-[14px] bg-[#99F6E4]'
                    : 'h-[3px] bg-white/45'
                }`}
                style={
                  isAmbientPlaying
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
              isAmbientPlaying ? 'text-white' : 'text-white/65'
            }`}
          >
            SOUND
          </span>
        </button>

        <button
          type="button"
          data-cursor="pointer"
          aria-label="Toggle studio audio mixer"
          aria-expanded={mixerOpen}
          disabled={!isPreloaderDone}
          onClick={() => setMixerOpen((prev) => !prev)}
          className="h-full pr-2.5 pl-1.5 flex items-center justify-center border-l border-white/[0.08] text-white/50 hover:text-white transition-colors cursor-pointer"
        >
          <ChevronDown
            className={`w-3 h-3 transition-transform duration-200 ${
              mixerOpen ? 'rotate-180 text-[#99F6E4]' : ''
            }`}
          />
        </button>
      </div>

      {mixerOpen && isPreloaderDone && (
        <div className="absolute right-0 top-full mt-2.5 z-[110] w-[228px]">
          <LiquidGlass
            variant="strong"
            shape="rounded"
            interactive={false}
            className="rounded-[18px] p-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.72)] space-y-3"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-body font-medium text-white/95">
                  Ambient Score
                </span>
                <button
                  type="button"
                  data-sound-toggle=""
                  onClick={() => void toggleAmbient()}
                  className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] tracking-[0.14em] uppercase border transition-colors cursor-pointer ${
                    isAmbientPlaying
                      ? 'border-[#14B8A6]/50 bg-[#14B8A6]/18 text-[#99F6E4]'
                      : 'border-white/[0.12] bg-white/[0.04] text-white/55 hover:text-white'
                  }`}
                >
                  {isAmbientPlaying ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                <input
                  type="range"
                  aria-label="Ambient background volume"
                  min={0}
                  max={100}
                  value={volumePct}
                  onChange={(e) => setAmbientVolume(Number(e.target.value) / 100)}
                  style={{
                    background: `linear-gradient(90deg, #14B8A6 ${volumePct}%, rgba(255,255,255,0.14) ${volumePct}%)`,
                  }}
                  className="flex-1 h-[3px] rounded-full appearance-none cursor-pointer accent-[#99F6E4]"
                />
                <span className="w-8 text-right font-mono text-[10px] tabular-nums text-white/60">
                  {volumePct}%
                </span>
              </div>
            </div>

            <div className="pt-2.5 border-t border-white/[0.08] flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-body font-medium text-white/95">
                  UI Micro-SFX
                </div>
                <div className="text-[10px] font-body text-white/45">
                  Hover · Click · Chimes
                </div>
              </div>
              <button
                type="button"
                data-sound-toggle=""
                onClick={toggleSfx}
                className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] tracking-[0.14em] uppercase border transition-colors cursor-pointer shrink-0 ${
                  isSfxEnabled
                    ? 'border-[#14B8A6]/50 bg-[#14B8A6]/18 text-[#99F6E4]'
                    : 'border-white/[0.12] bg-white/[0.04] text-white/55 hover:text-white'
                }`}
              >
                {isSfxEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
          </LiquidGlass>
        </div>
      )}
    </div>
  );
}
