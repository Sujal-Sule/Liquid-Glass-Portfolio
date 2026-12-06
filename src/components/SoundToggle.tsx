import { useLayoutEffect, useRef } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  GlassPopover,
  GlassPopoverContent,
  GlassPopoverTitle,
  GlassPopoverTrigger,
} from '@/components/liquid-glass/glass-popover';
import { RangeSlider } from '@/components/liquid-glass/controls/RangeSlider';
import { Switch } from '@/components/liquid-glass/controls/Switch';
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

  const wrapperRef = useRef<HTMLDivElement>(null);
  const hasEnteredRef = useRef(false);

  useLayoutEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      gsap.set(wrapper, { y: 0, autoAlpha: 1, clearProps: 'transform,opacity,visibility' });
      return;
    }

    if (!isPreloaderDone) {
      gsap.set(wrapper, { y: -18, autoAlpha: 0 });
      return;
    }

    if (hasEnteredRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        wrapper,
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
    }, wrapper);

    return () => ctx.revert();
  }, [isPreloaderDone]);

  const handleVolumeChange = (value: number) => {
    const clamped = Math.max(0, Math.min(100, value));
    setAmbientVolume(clamped / 100);
    if (clamped > 0 && !isAmbientPlaying) {
      void toggleAmbient();
    }
  };

  return (
    <div
      ref={wrapperRef}
      className={!isPreloaderDone ? 'pointer-events-none opacity-0 invisible' : 'pointer-events-auto'}
    >
      <GlassPopover from="top" tempo="quick">
        <GlassPopoverTrigger
          disabled={!isPreloaderDone}
          data-cursor="pointer"
          aria-label="Open studio audio mixer"
          className={`!h-10 !px-3.5 text-xs ${
            isAmbientPlaying ? 'border-[#14B8A6]/45' : ''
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
              isAmbientPlaying ? 'text-white' : 'text-white/70'
            }`}
          >
            SOUND
          </span>
          <ChevronDown className="w-3 h-3 text-white/55" />
        </GlassPopoverTrigger>

        <GlassPopoverContent
          over="edge"
          side="bottom"
          align="end"
          className="w-[272px] p-4 rounded-[26px]"
        >
          <div className="flex items-center justify-between gap-2 pb-1 border-b border-white/[0.08]">
            <GlassPopoverTitle className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/60">
              Studio Audio Mixer
            </GlassPopoverTitle>
            <button
              type="button"
              data-sound-toggle=""
              onClick={() => void toggleAmbient()}
              className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] tracking-[0.14em] uppercase border transition-colors cursor-pointer ${
                isAmbientPlaying
                  ? 'border-[#14B8A6]/50 bg-[#14B8A6]/18 text-[#99F6E4]'
                  : 'border-white/[0.12] bg-white/[0.05] text-white/60 hover:text-white'
              }`}
            >
              {isAmbientPlaying ? 'Mute' : 'Play'}
            </button>
          </div>

          <div className="flex flex-col gap-3">
            <div className="w-full [&>div]:w-full [&>div]:justify-between">
              <Switch
                label="Ambient Score"
                description="Background Soundtrack"
                labelSide="left"
                size="sm"
                color="#14B8A6"
                checked={isAmbientPlaying}
                onChange={() => void toggleAmbient()}
              />
            </div>

            <div data-slider="">
              <RangeSlider
                label="Ambient Volume"
                showValue
                min={0}
                max={100}
                step={1}
                size="sm"
                color="#14B8A6"
                value={Math.round(ambientVolume * 100)}
                onChange={handleVolumeChange}
              />
            </div>
          </div>

          <div className="pt-2.5 border-t border-white/[0.08] w-full [&>div]:w-full [&>div]:justify-between">
            <Switch
              label="UI Micro-SFX"
              description="Hover · Click · Chimes"
              labelSide="left"
              size="sm"
              color="#14B8A6"
              checked={isSfxEnabled}
              onChange={toggleSfx}
            />
          </div>
        </GlassPopoverContent>
      </GlassPopover>
    </div>
  );
}
