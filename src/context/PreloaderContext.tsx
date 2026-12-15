import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { useLocation } from 'react-router-dom';
import { scheduleScrollTriggerRefresh } from '../lib/gsapSetup';
import { useSmoothScroll } from './SmoothScrollContext';

const SESSION_KEY = 'sujal_intro_seen';

interface PreloaderContextValue {
  isPreloaderDone: boolean;
  isCurtainMounted: boolean;
  targetProgressRef: RefObject<number>;
  milestoneLabelRef: RefObject<string>;
  markHeroReady: () => void;
  triggerRevealHandoff: () => void;
  finishCurtain: () => void;
}

const defaultProgressRef: RefObject<number> = { current: 100 };
const defaultLabelRef: RefObject<string> = { current: 'READY' };

const PreloaderContext = createContext<PreloaderContextValue>({
  isPreloaderDone: true,
  isCurtainMounted: false,
  targetProgressRef: defaultProgressRef,
  milestoneLabelRef: defaultLabelRef,
  markHeroReady: () => {},
  triggerRevealHandoff: () => {},
  finishCurtain: () => {},
});

export function usePreloader() {
  return useContext(PreloaderContext);
}

function shouldPlayIntro(pathname: string): boolean {
  if (typeof window === 'undefined') return false;
  if (pathname !== '/') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;

  const params = new URLSearchParams(window.location.search);
  return params.get('intro') === '1';
}

export function PreloaderProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { setLocked } = useSmoothScroll();

  const [isCurtainMounted, setIsCurtainMounted] = useState(() => shouldPlayIntro(pathname));
  const [isPreloaderDone, setIsPreloaderDone] = useState(() => !shouldPlayIntro(pathname));

  const targetProgressRef = useRef(isCurtainMounted ? 30 : 100);
  const milestoneLabelRef = useRef(
    isCurtainMounted ? 'SUJAL SULE · LOADING TYPOGRAPHY' : 'READY',
  );

  const fontsReadyRef = useRef(!isCurtainMounted);
  const heroReadyRef = useRef(!isCurtainMounted);
  const hasLockedScrollRef = useRef(false);

  const updateMilestones = useCallback(() => {
    if (!isCurtainMounted) return;

    const fontsDone = fontsReadyRef.current;
    const heroDone = heroReadyRef.current;

    if (fontsDone && heroDone) {
      targetProgressRef.current = 100;
      milestoneLabelRef.current = 'READY';
    } else if (fontsDone) {
      targetProgressRef.current = Math.max(targetProgressRef.current, 65);
      milestoneLabelRef.current = 'INITIALIZING SHADERS';
    } else if (heroDone) {
      targetProgressRef.current = Math.max(targetProgressRef.current, 65);
      milestoneLabelRef.current = 'SUJAL SULE · LOADING TYPOGRAPHY';
    } else {
      targetProgressRef.current = Math.max(targetProgressRef.current, 30);
      milestoneLabelRef.current = 'SUJAL SULE · LOADING TYPOGRAPHY';
    }
  }, [isCurtainMounted]);

  const markHeroReady = useCallback(() => {
    if (heroReadyRef.current) return;
    heroReadyRef.current = true;
    targetProgressRef.current = Math.max(targetProgressRef.current, 95);
    updateMilestones();
  }, [updateMilestones]);

  useEffect(() => {
    if (!isCurtainMounted) {
      document.documentElement.removeAttribute('data-intro-pending');
      return;
    }

    const coverFailsafeTimer = window.setTimeout(() => {
      document.documentElement.removeAttribute('data-intro-pending');
    }, 1800);

    try {
      window.sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // Ignore storage errors in restricted environments.
    }

    hasLockedScrollRef.current = true;
    setLocked(true);
    document.body.style.overflow = 'hidden';
    window.scrollTo({ top: 0, behavior: 'auto' });

    const preventScroll = (event: WheelEvent | TouchEvent) => {
      if (event.cancelable) {
        event.preventDefault();
      }
    };

    window.addEventListener('wheel', preventScroll, { passive: false });
    window.addEventListener('touchmove', preventScroll, { passive: false });

    let cancelled = false;
    updateMilestones();

    const safetyTimer = window.setTimeout(() => {
      if (cancelled) return;
      fontsReadyRef.current = true;
      heroReadyRef.current = true;
      targetProgressRef.current = 100;
      milestoneLabelRef.current = 'READY';
    }, 1400);

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (cancelled) return;
        fontsReadyRef.current = true;
        updateMilestones();
      });
    } else {
      fontsReadyRef.current = true;
      updateMilestones();
    }

    return () => {
      cancelled = true;
      window.clearTimeout(coverFailsafeTimer);
      window.clearTimeout(safetyTimer);
      window.removeEventListener('wheel', preventScroll);
      window.removeEventListener('touchmove', preventScroll);
    };
  }, [isCurtainMounted, setLocked, updateMilestones]);

  useEffect(() => {
    if (isCurtainMounted || !hasLockedScrollRef.current) return;
    hasLockedScrollRef.current = false;
    document.body.style.overflow = '';
    setLocked(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
    scheduleScrollTriggerRefresh();
  }, [isCurtainMounted, setLocked]);

  useEffect(() => {
    return () => {
      if (hasLockedScrollRef.current) {
        document.body.style.overflow = '';
        setLocked(false);
      }
    };
  }, [setLocked]);

  const triggerRevealHandoff = useCallback(() => {
    setIsPreloaderDone(true);
  }, []);

  const finishCurtain = useCallback(() => {
    setIsPreloaderDone(true);
    setIsCurtainMounted(false);
  }, []);

  const value = useMemo(
    () => ({
      isPreloaderDone,
      isCurtainMounted,
      targetProgressRef,
      milestoneLabelRef,
      markHeroReady,
      triggerRevealHandoff,
      finishCurtain,
    }),
    [
      isPreloaderDone,
      isCurtainMounted,
      markHeroReady,
      triggerRevealHandoff,
      finishCurtain,
    ],
  );

  return <PreloaderContext.Provider value={value}>{children}</PreloaderContext.Provider>;
}
