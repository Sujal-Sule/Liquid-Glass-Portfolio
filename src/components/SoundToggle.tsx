import { Suspense, lazy, useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { useSound } from '../context/SoundContext';
import { usePreloader } from '../context/PreloaderContext';
import { gsap } from '../lib/gsapSetup';

const SoundMixerPopover = lazy(() => import('./SoundMixerPopover'));

const WAVE_BARS = [
  { delay: '0s', duration: '1.05s' },
  { delay: '0.18s', duration: '0.88s' },
  { delay: '0.32s', duration: '1.16s' },
  { delay: '0.1s', duration: '0.94s' },
];

export default function SoundToggle() {
  const { isAmbientPlaying } = useSound();
  const { isPreloaderDone } = usePreloader();

  const wrapperRef = useRef<HTMLDivElement>(null);
  const hasEnteredRef = useRef(false);
  const [shouldMountMixer, setShouldMountMixer] = useState(false);
  const [openOnMount, setOpenOnMount] = useState(false);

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

  const preloadMixer = () => {
    void import('./SoundMixerPopover');
    setShouldMountMixer(true);
  };

  const triggerLabel = (
    <>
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
      <ChevronDown className="w-3 h-3 text-white/55" aria-hidden="true" />
    </>
  );

  const fallbackTrigger = (
    <GlassButton
      size="md"
      tint={0.35}
      disabled={!isPreloaderDone}
      data-cursor="pointer"
      aria-label="Open studio audio mixer"
      onPointerEnter={preloadMixer}
      onFocus={preloadMixer}
      onClick={() => {
        setOpenOnMount(true);
        setShouldMountMixer(true);
      }}
      className={`!h-10 !px-3.5 text-xs ${
        isAmbientPlaying ? 'border-[#14B8A6]/45' : ''
      }`}
    >
      {triggerLabel}
    </GlassButton>
  );

  return (
    <div
      ref={wrapperRef}
      className={!isPreloaderDone ? 'pointer-events-none opacity-0 invisible' : 'pointer-events-auto'}
    >
      {shouldMountMixer ? (
        <Suspense fallback={fallbackTrigger}>
          <SoundMixerPopover
            disabled={!isPreloaderDone}
            isAmbientPlaying={isAmbientPlaying}
            initialOpen={openOnMount}
            triggerLabel={triggerLabel}
          />
        </Suspense>
      ) : (
        fallbackTrigger
      )}
    </div>
  );
}
