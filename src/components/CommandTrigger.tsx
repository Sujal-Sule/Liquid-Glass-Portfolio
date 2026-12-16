import { useEffect, useState } from 'react';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { useCommandPalette } from '../context/CommandPaletteContext';
import { usePreloader } from '../context/PreloaderContext';
import SujalAIGlyph from './SujalAIGlyph';

export default function CommandTrigger() {
  const { openPalette } = useCommandPalette();
  const { isPreloaderDone } = usePreloader();
  const [shortcutLabel, setShortcutLabel] = useState<'⌘K' | 'CTRL K'>('⌘K');

  useEffect(() => {
    const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
    setShortcutLabel(isMac ? '⌘K' : 'CTRL K');
  }, []);

  return (
    <div
      className={`transition-[transform,opacity] duration-700 ease-out will-change-transform ${
        isPreloaderDone
          ? 'translate-y-0 opacity-100 pointer-events-auto'
          : '-translate-y-[18px] opacity-0 pointer-events-none invisible'
      }`}
    >
      <GlassButton
        size="md"
        tint={0.35}
        data-cursor="pointer"
        aria-label="Ask AI or open command palette"
        aria-keyshortcuts="Meta+K Control+K Slash"
        disabled={!isPreloaderDone}
        onClick={openPalette}
        className="!px-3 sm:!px-3.5 text-white"
      >
        <span
          className="inline-flex items-center justify-center will-change-transform drop-shadow-[0_0_8px_rgba(20,184,166,0.45)]"
        >
          <SujalAIGlyph size={15} className="text-[#99F6E4]" />
        </span>

        <span className="text-[11px] sm:text-xs font-body font-medium tracking-[0.02em] whitespace-nowrap sm:hidden">
          AI
        </span>
        <span className="hidden sm:inline text-xs font-body font-medium tracking-[0.02em] whitespace-nowrap">
          Ask AI
        </span>

        <kbd className="hidden sm:inline lg:hidden xl:inline font-mono text-[9.5px] tracking-[0.12em] uppercase text-white/70 bg-white/[0.08] border border-white/[0.12] rounded-md px-1.5 py-0.5 leading-none whitespace-nowrap">
          {shortcutLabel}
        </kbd>
      </GlassButton>
    </div>
  );
}
