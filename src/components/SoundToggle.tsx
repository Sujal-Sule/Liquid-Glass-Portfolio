import { Suspense, lazy, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { useSound } from '../context/SoundContext';
import { usePreloader } from '../context/PreloaderContext';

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

  const [shouldMountMixer, setShouldMountMixer] = useState(false);
  const [openOnMount, setOpenOnMount] = useState(false);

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
      className={`transition-[transform,opacity] duration-700 ease-out will-change-transform ${
        isPreloaderDone
          ? 'translate-y-0 opacity-100 pointer-events-auto'
          : '-translate-y-[18px] opacity-0 pointer-events-none invisible'
      }`}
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
