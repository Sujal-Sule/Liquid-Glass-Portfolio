import { useEffect, useState, type ReactNode } from 'react';
import {
  GlassPopover,
  GlassPopoverContent,
  GlassPopoverTitle,
  GlassPopoverTrigger,
} from '@/components/liquid-glass/glass-popover';
import { RangeSlider } from '@/components/liquid-glass/controls/RangeSlider';
import { Switch } from '@/components/liquid-glass/controls/Switch';
import { useSound } from '../context/SoundContext';

interface SoundMixerPopoverProps {
  disabled: boolean;
  isAmbientPlaying: boolean;
  initialOpen?: boolean;
  triggerLabel: ReactNode;
}

export default function SoundMixerPopover({
  disabled,
  isAmbientPlaying,
  initialOpen = false,
  triggerLabel,
}: SoundMixerPopoverProps) {
  const {
    toggleAmbient,
    ambientVolume,
    setAmbientVolume,
    isSfxEnabled,
    toggleSfx,
  } = useSound();

  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!initialOpen) return;
    const rafId = window.requestAnimationFrame(() => {
      setOpen(true);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [initialOpen]);

  const handleVolumeChange = (value: number) => {
    const clamped = Math.max(0, Math.min(100, value));
    setAmbientVolume(clamped / 100);
    if (clamped > 0 && !isAmbientPlaying) {
      void toggleAmbient();
    }
  };

  return (
    <GlassPopover from="top" tempo="quick" open={open} onOpenChange={setOpen}>
      <GlassPopoverTrigger
        disabled={disabled}
        data-cursor="pointer"
        aria-label="Open studio audio mixer"
        className={`!h-10 !px-3.5 text-xs ${
          isAmbientPlaying ? 'border-[#14B8A6]/45' : ''
        }`}
      >
        {triggerLabel}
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
  );
}
