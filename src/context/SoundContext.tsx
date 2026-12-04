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
import { soundEngine } from '../lib/soundEngine';

interface SoundContextValue {
  isSoundEnabled: boolean;
  toggleSound: () => Promise<void>;
  playGlassHover: () => void;
  playGlassClick: () => void;
  playDetentTick: () => void;
  playPortalLock: () => void;
  playFlipTransition: (opening?: boolean) => void;
  playSuccessChime: () => void;
}

const INTERACTIVE_SELECTOR =
  'a, button, [data-cursor="view"], [data-cursor="copy"], [data-sound="hover"]';

function isElementDisabled(el: HTMLElement): boolean {
  if ('disabled' in el && Boolean((el as HTMLButtonElement).disabled)) return true;
  if (el.getAttribute('aria-disabled') === 'true') return true;
  return false;
}

const SoundContext = createContext<SoundContextValue>({
  isSoundEnabled: false,
  toggleSound: async () => {},
  playGlassHover: () => {},
  playGlassClick: () => {},
  playDetentTick: () => {},
  playPortalLock: () => {},
  playFlipTransition: () => {},
  playSuccessChime: () => {},
});

export function useSound() {
  return useContext(SoundContext);
}

export function SoundProvider({ children }: { children: ReactNode }) {
  const [isSoundEnabled, setIsSoundEnabled] = useState(false);
  const enabledRef = useRef(false);
  const lastHoveredRef = useRef<HTMLElement | null>(null);

  const toggleSound = useCallback(async () => {
    if (enabledRef.current) {
      enabledRef.current = false;
      setIsSoundEnabled(false);
      await soundEngine.disable();
      return;
    }

    const active = await soundEngine.enable();
    enabledRef.current = active;
    setIsSoundEnabled(active);
    if (active) {
      soundEngine.playSuccessChime();
    }
  }, []);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) {
        void soundEngine.suspendIfActive();
      } else if (enabledRef.current) {
        void soundEngine.resumeIfEnabled();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    const onPointerEnter = (event: PointerEvent) => {
      if (!enabledRef.current) return;
      if (event.pointerType && event.pointerType !== 'mouse') return;
      if (!(event.target instanceof Element)) return;

      const interactive = event.target.closest<HTMLElement>(INTERACTIVE_SELECTOR);
      if (!interactive || isElementDisabled(interactive)) return;
      if (interactive === lastHoveredRef.current) return;

      lastHoveredRef.current = interactive;
      soundEngine.playGlassHover();
    };

    const onPointerLeave = (event: PointerEvent) => {
      if (!(event.target instanceof Element)) return;
      if (event.target === lastHoveredRef.current) {
        lastHoveredRef.current = null;
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      if (!enabledRef.current) return;
      if (!(event.target instanceof Element)) return;
      const interactive = event.target.closest<HTMLElement>(INTERACTIVE_SELECTOR);
      if (!interactive || isElementDisabled(interactive)) return;
      if (interactive.hasAttribute('data-sound-toggle')) return;

      soundEngine.playGlassClick(false);
    };

    const onEmailCopied = () => {
      if (!enabledRef.current) return;
      soundEngine.playSuccessChime();
    };

    document.addEventListener('pointerenter', onPointerEnter, { capture: true, passive: true });
    document.addEventListener('pointerleave', onPointerLeave, { capture: true, passive: true });
    document.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true });
    window.addEventListener('sujal:email-copied', onEmailCopied);

    return () => {
      document.removeEventListener('pointerenter', onPointerEnter, true);
      document.removeEventListener('pointerleave', onPointerLeave, true);
      document.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('sujal:email-copied', onEmailCopied);
    };
  }, []);

  const playGlassHover = useCallback(() => soundEngine.playGlassHover(), []);
  const playGlassClick = useCallback(() => soundEngine.playGlassClick(false), []);
  const playDetentTick = useCallback(() => soundEngine.playDetentTick(), []);
  const playPortalLock = useCallback(() => soundEngine.playPortalLock(), []);
  const playFlipTransition = useCallback((opening = true) => {
    soundEngine.playFlipTransition(opening);
  }, []);
  const playSuccessChime = useCallback(() => soundEngine.playSuccessChime(), []);

  const value = useMemo(
    () => ({
      isSoundEnabled,
      toggleSound,
      playGlassHover,
      playGlassClick,
      playDetentTick,
      playPortalLock,
      playFlipTransition,
      playSuccessChime,
    }),
    [
      isSoundEnabled,
      toggleSound,
      playGlassHover,
      playGlassClick,
      playDetentTick,
      playPortalLock,
      playFlipTransition,
      playSuccessChime,
    ],
  );

  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>;
}
