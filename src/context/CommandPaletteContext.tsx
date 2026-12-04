import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useSmoothScroll } from './SmoothScrollContext';
import { useCaseStudy } from './CaseStudyContext';
import { usePreloader } from './PreloaderContext';
import { useSound } from './SoundContext';

export interface ClosePaletteOptions {
  restoreFocus?: boolean;
  keepScrollLocked?: boolean;
}

interface CommandPaletteContextValue {
  isOpen: boolean;
  openPalette: () => void;
  closePalette: (options?: ClosePaletteOptions) => void;
  togglePalette: () => void;
}

const CommandPaletteContext = createContext<CommandPaletteContextValue>({
  isOpen: false,
  openPalette: () => {},
  closePalette: () => {},
  togglePalette: () => {},
});

export function useCommandPalette() {
  return useContext(CommandPaletteContext);
}

function isEditableTarget(target: EventTarget | null): boolean {
  const el = target instanceof HTMLElement ? target : null;
  if (!el) return false;
  if (el.isContentEditable) return true;
  return Boolean(el.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]'));
}

export function CommandPaletteProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  const { lenis } = useSmoothScroll();
  const { activeCaseStudy } = useCaseStudy();
  const { isPreloaderDone } = usePreloader();
  const { playGlassClick } = useSound();

  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;

  const isPreloaderDoneRef = useRef(isPreloaderDone);
  isPreloaderDoneRef.current = isPreloaderDone;

  const activeCaseStudyRef = useRef(activeCaseStudy);
  activeCaseStudyRef.current = activeCaseStudy;

  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  const openPalette = useCallback(() => {
    if (!isPreloaderDoneRef.current || isOpenRef.current) return;
    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    lenis?.stop();
    playGlassClick();
    setIsOpen(true);
  }, [lenis, playGlassClick]);

  const closePalette = useCallback(
    (options?: ClosePaletteOptions) => {
      if (!isOpenRef.current) return;
      const restoreFocus = options?.restoreFocus ?? true;
      const keepScrollLocked = options?.keepScrollLocked ?? false;

      setIsOpen(false);

      if (!keepScrollLocked && !activeCaseStudyRef.current && isPreloaderDoneRef.current) {
        requestAnimationFrame(() => {
          lenis?.start();
        });
      }

      if (restoreFocus) {
        const previous = previouslyFocusedRef.current;
        previouslyFocusedRef.current = null;
        if (previous && previous.isConnected) {
          requestAnimationFrame(() => {
            previous.focus({ preventScroll: true });
          });
        }
      } else {
        previouslyFocusedRef.current = null;
      }
    },
    [lenis],
  );

  const togglePalette = useCallback(() => {
    if (isOpenRef.current) {
      closePalette();
    } else {
      openPalette();
    }
  }, [openPalette, closePalette]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isPreloaderDoneRef.current) return;

      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        togglePalette();
        return;
      }

      if (
        event.key === '/' &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !isOpenRef.current &&
        !isEditableTarget(event.target)
      ) {
        event.preventDefault();
        openPalette();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openPalette, togglePalette]);

  const value = useMemo(
    () => ({
      isOpen,
      openPalette,
      closePalette,
      togglePalette,
    }),
    [isOpen, openPalette, closePalette, togglePalette],
  );

  return (
    <CommandPaletteContext.Provider value={value}>{children}</CommandPaletteContext.Provider>
  );
}
