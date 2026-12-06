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

const SFX_STORAGE_KEY = 'sujal:audio:sfx';
const AMBIENT_VOL_STORAGE_KEY = 'sujal:audio:ambient-volume';
const DEFAULT_AMBIENT_VOLUME = 0.22;

interface SoundContextValue {
  isAmbientPlaying: boolean;
  toggleAmbient: () => Promise<void>;
  ambientVolume: number;
  setAmbientVolume: (v: number) => void;
  isSfxEnabled: boolean;
  toggleSfx: () => void;
  isSoundEnabled: boolean;
  isEnabled: boolean;
  isMuted: boolean;
  toggleSound: () => Promise<void>;
  playGlassHover: () => void;
  playGlassClick: () => void;
  playDetentTick: () => void;
  playPortalLock: () => void;
  playFlipTransition: (opening?: boolean) => void;
  playSuccessChime: () => void;
}

const INTERACTIVE_SELECTOR =
  'a, button, [role="radio"], [role="switch"], [role="tab"], [data-cursor="view"], [data-cursor="copy"], [data-sound="hover"]';

function isElementDisabled(el: HTMLElement): boolean {
  if ('disabled' in el && Boolean((el as HTMLButtonElement).disabled)) return true;
  if (el.getAttribute('aria-disabled') === 'true') return true;
  return false;
}

const SoundContext = createContext<SoundContextValue>({
  isAmbientPlaying: false,
  toggleAmbient: async () => {},
  ambientVolume: DEFAULT_AMBIENT_VOLUME,
  setAmbientVolume: () => {},
  isSfxEnabled: true,
  toggleSfx: () => {},
  isSoundEnabled: false,
  isEnabled: true,
  isMuted: false,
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
  const [isAmbientPlaying, setIsAmbientPlaying] = useState(false);
  const [isSfxEnabled, setIsSfxEnabled] = useState(true);
  const [ambientVolume, setAmbientVolumeState] = useState(DEFAULT_AMBIENT_VOLUME);

  const ambientPlayingRef = useRef(false);
  const sfxEnabledRef = useRef(true);
  const lastHoveredRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let initialVolume = DEFAULT_AMBIENT_VOLUME;
    try {
      const savedVol = window.localStorage.getItem(AMBIENT_VOL_STORAGE_KEY);
      if (savedVol !== null) {
        const parsed = Number(savedVol);
        if (Number.isFinite(parsed)) {
          initialVolume = Math.max(0, Math.min(1, parsed));
        }
      }
      const savedSfx = window.localStorage.getItem(SFX_STORAGE_KEY);
      const initialSfx = savedSfx !== 'false';
      setIsSfxEnabled(initialSfx);
      sfxEnabledRef.current = initialSfx;
      soundEngine.setSfxEnabled(initialSfx);
    } catch {
      soundEngine.setSfxEnabled(true);
    }
    setAmbientVolumeState(initialVolume);
    soundEngine.setAmbientVolume(initialVolume);
  }, []);

  useEffect(() => {
    let unlocked = false;
    const unlockOnce = () => {
      if (unlocked) return;
      unlocked = true;
      void soundEngine.unlockAudioContext();
      window.removeEventListener('pointerdown', unlockOnce, true);
      window.removeEventListener('keydown', unlockOnce, true);
    };

    window.addEventListener('pointerdown', unlockOnce, { capture: true, passive: true });
    window.addEventListener('keydown', unlockOnce, { capture: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnce, true);
      window.removeEventListener('keydown', unlockOnce, true);
    };
  }, []);

  const toggleAmbient = useCallback(async () => {
    if (ambientPlayingRef.current) {
      ambientPlayingRef.current = false;
      setIsAmbientPlaying(false);
      await soundEngine.disableAmbient();
      if (sfxEnabledRef.current) {
        soundEngine.playGlassClick(true);
      }
      return;
    }

    const started = await soundEngine.enableAmbient();
    ambientPlayingRef.current = started;
    setIsAmbientPlaying(started);
    if (started && sfxEnabledRef.current) {
      soundEngine.playSuccessChime();
    }
  }, []);

  const setAmbientVolume = useCallback((volume: number) => {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : DEFAULT_AMBIENT_VOLUME));
    setAmbientVolumeState(clamped);
    soundEngine.setAmbientVolume(clamped);
    try {
      window.localStorage.setItem(AMBIENT_VOL_STORAGE_KEY, String(clamped));
    } catch {
      // noop
    }
  }, []);

  const toggleSfx = useCallback(() => {
    const next = !sfxEnabledRef.current;
    sfxEnabledRef.current = next;
    setIsSfxEnabled(next);
    soundEngine.setSfxEnabled(next);
    try {
      window.localStorage.setItem(SFX_STORAGE_KEY, String(next));
    } catch {
      // noop
    }
    if (next) {
      void soundEngine.unlockAudioContext().then((running) => {
        if (running) soundEngine.playSuccessChime();
      });
    }
  }, []);

  useEffect(() => {
    const onVisibilityChange = () => {
      soundEngine.handleVisibilityChange(document.hidden);
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    const onPointerEnter = (event: PointerEvent) => {
      if (!sfxEnabledRef.current) return;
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
      if (!sfxEnabledRef.current) return;
      if (!(event.target instanceof Element)) return;
      const interactive = event.target.closest<HTMLElement>(INTERACTIVE_SELECTOR);
      if (!interactive || isElementDisabled(interactive)) return;
      if (interactive.hasAttribute('data-sound-toggle')) return;

      void soundEngine.unlockAudioContext().then((running) => {
        if (running) {
          soundEngine.playGlassClick(false);
        }
      });
    };

    const onEmailCopied = () => {
      if (!sfxEnabledRef.current) return;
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

  const playGlassHover = useCallback(() => {
    if (sfxEnabledRef.current) soundEngine.playGlassHover();
  }, []);
  const playGlassClick = useCallback(() => {
    if (sfxEnabledRef.current) soundEngine.playGlassClick(false);
  }, []);
  const playDetentTick = useCallback(() => {
    if (sfxEnabledRef.current) soundEngine.playDetentTick();
  }, []);
  const playPortalLock = useCallback(() => {
    if (sfxEnabledRef.current) soundEngine.playPortalLock();
  }, []);
  const playFlipTransition = useCallback((opening = true) => {
    if (sfxEnabledRef.current) soundEngine.playFlipTransition(opening);
  }, []);
  const playSuccessChime = useCallback(() => {
    if (sfxEnabledRef.current) soundEngine.playSuccessChime();
  }, []);

  const value = useMemo(
    () => ({
      isAmbientPlaying,
      toggleAmbient,
      ambientVolume,
      setAmbientVolume,
      isSfxEnabled,
      toggleSfx,
      isSoundEnabled: isAmbientPlaying,
      isEnabled: isSfxEnabled,
      isMuted: !isSfxEnabled,
      toggleSound: toggleAmbient,
      playGlassHover,
      playGlassClick,
      playDetentTick,
      playPortalLock,
      playFlipTransition,
      playSuccessChime,
    }),
    [
      isAmbientPlaying,
      toggleAmbient,
      ambientVolume,
      setAmbientVolume,
      isSfxEnabled,
      toggleSfx,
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
