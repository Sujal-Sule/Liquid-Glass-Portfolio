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
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import {
  getLoadedScrollTriggerById,
  notifyScrollTriggerUpdate,
  refreshAllLoadedScrollTriggers,
  requestScrollTriggerRefresh,
} from '../lib/gsapRuntime';

interface ScrollToOptions {
  offset?: number;
  duration?: number;
  immediate?: boolean;
  onComplete?: () => void;
}

interface SmoothScrollContextValue {
  lenis: Lenis | null;
  scrollToSection: (target: string | number, options?: ScrollToOptions) => void;
  setLocked: (locked: boolean) => void;
  refresh: () => void;
}

const ANCHORED_SECTION_IDS = new Set([
  'about',
  'experience',
  'stack',
  'hackathons',
  'resume',
]);

const NAV_LANDING_TOP_PX = 96;

interface ActiveJumpState {
  el: HTMLElement;
  explicitOffset?: number;
  aimedY: number;
  endTimeMs: number;
  lastCheckMs: number;
  refreshedArchives: boolean;
  onComplete?: () => void;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue>({
  lenis: null,
  scrollToSection: () => {},
  setLocked: () => {},
  refresh: () => {},
});

export function useSmoothScroll() {
  return useContext(SmoothScrollContext);
}

export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const [lenis, setLenis] = useState<Lenis | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const activeJumpRef = useRef<ActiveJumpState | null>(null);
  const [locked, setLocked] = useState(false);
  const prevLockedRef = useRef(false);
  const { pathname } = useLocation();
  const prevPathnameRef = useRef(pathname);

  const measureSectionTargetY = useCallback(
    (el: HTMLElement, explicitOffset?: number, allowRefresh = false): number => {
      if (el.id === 'portfolio') {
        return 0;
      }

      const isDesktop = window.matchMedia('(min-width: 1024px)').matches;

      if (el.id === 'expertise' && isDesktop) {
        const scrollable = el.offsetHeight - window.innerHeight;
        if (scrollable > 40) {
          return Math.max(0, el.getBoundingClientRect().top + window.scrollY + scrollable);
        }
      }

      if (el.id === 'archives' && isDesktop) {
        if (allowRefresh) {
          refreshAllLoadedScrollTriggers();
        }
        const horizontalTrigger = getLoadedScrollTriggerById('projects-horizontal');
        if (horizontalTrigger) {
          return Math.max(0, horizontalTrigger.start);
        }
        const pinStage = el.querySelector<HTMLElement>('[data-projects-pin-stage]') ?? el;
        return Math.max(0, pinStage.getBoundingClientRect().top + window.scrollY);
      }

      if (ANCHORED_SECTION_IDS.has(el.id) || el.id === 'archives') {
        const anchor = el.querySelector<HTMLElement>('[data-nav-anchor]') ?? el;
        return Math.max(0, anchor.getBoundingClientRect().top + window.scrollY - NAV_LANDING_TOP_PX);
      }

      const fallbackOffset = explicitOffset ?? -40;
      return Math.max(0, el.getBoundingClientRect().top + window.scrollY + fallbackOffset);
    },
    [],
  );

  const scheduleSettleCheck = useCallback(
    (instance: Lenis, jump: ActiveJumpState) => {
      window.requestAnimationFrame(() => {
        if (activeJumpRef.current !== jump) return;
        const finalY = measureSectionTargetY(
          jump.el,
          jump.explicitOffset,
          jump.el.id === 'archives',
        );
        if (Math.abs(finalY - window.scrollY) > 6) {
          jump.aimedY = finalY;
          instance.scrollTo(finalY, {
            duration: 0.25,
            onComplete: () => {
              if (activeJumpRef.current === jump) {
                activeJumpRef.current = null;
                jump.onComplete?.();
              }
            },
          });
        } else {
          activeJumpRef.current = null;
          jump.onComplete?.();
        }
      });
    },
    [measureSectionTargetY],
  );

  useEffect(() => {
    let cancelled = false;
    let instance: Lenis | null = null;
    let lenisRafId: number | null = null;
    let handleRefresh: (() => void) | null = null;
    let handleJumpDrift: (() => void) | null = null;
    let clearOnUserInput: (() => void) | null = null;

    const initLenis = () => {
      if (cancelled) return;
      const lenisInstance = new Lenis({
        lerp: 0.08,
        duration: 1.2,
        smoothWheel: true,
        wheelMultiplier: 0.9,
      });

      instance = lenisInstance;
      lenisRef.current = lenisInstance;
      setLenis(lenisInstance);

      lenisInstance.on('scroll', notifyScrollTriggerUpdate);

      clearOnUserInput = () => {
        activeJumpRef.current = null;
      };
      window.addEventListener('wheel', clearOnUserInput, { passive: true });
      window.addEventListener('touchstart', clearOnUserInput, { passive: true });

      handleJumpDrift = () => {
        const jump = activeJumpRef.current;
        if (!jump) return;

        const now = performance.now();
        if (now - jump.lastCheckMs < 110) return;
        jump.lastCheckMs = now;

        const needsRefresh =
          jump.el.id === 'archives' && !jump.refreshedArchives && jump.endTimeMs - now < 650;
        if (needsRefresh) {
          jump.refreshedArchives = true;
        }

        const freshY = measureSectionTargetY(jump.el, jump.explicitOffset, needsRefresh);
        if (Math.abs(freshY - jump.aimedY) > 8) {
          jump.aimedY = freshY;
          const remainingSec = Math.max(0.28, (jump.endTimeMs - now) / 1000);
          lenisInstance.scrollTo(freshY, {
            duration: remainingSec,
            onComplete: () => {
              if (activeJumpRef.current === jump) {
                scheduleSettleCheck(lenisInstance, jump);
              }
            },
          });
        }
      };
      lenisInstance.on('scroll', handleJumpDrift);

      const tickLenis = (now: number) => {
        if (cancelled) return;
        lenisInstance.raf(now);
        lenisRafId = window.requestAnimationFrame(tickLenis);
      };
      lenisRafId = window.requestAnimationFrame(tickLenis);

      handleRefresh = () => requestScrollTriggerRefresh();
      window.addEventListener('load', handleRefresh);

      if (document.fonts?.ready) {
        document.fonts.ready.then(() => {
          if (!cancelled) {
            requestScrollTriggerRefresh();
          }
        });
      }
    };

    const rafId = window.requestAnimationFrame(initLenis);

    return () => {
      cancelled = true;
      activeJumpRef.current = null;
      window.cancelAnimationFrame(rafId);
      if (lenisRafId !== null) window.cancelAnimationFrame(lenisRafId);
      if (clearOnUserInput) {
        window.removeEventListener('wheel', clearOnUserInput);
        window.removeEventListener('touchstart', clearOnUserInput);
      }
      if (handleRefresh) window.removeEventListener('load', handleRefresh);
      if (instance) {
        instance.off('scroll', notifyScrollTriggerUpdate);
        if (handleJumpDrift) instance.off('scroll', handleJumpDrift);
        instance.destroy();
      }
      lenisRef.current = null;
      setLenis(null);
    };
  }, [measureSectionTargetY, scheduleSettleCheck]);

  useEffect(() => {
    const instance = lenisRef.current;
    const wasLocked = prevLockedRef.current;
    prevLockedRef.current = locked;
    if (!instance) return;

    if (locked) {
      instance.stop();
    } else if (wasLocked) {
      instance.start();
      requestScrollTriggerRefresh();
    }
  }, [locked]);

  useEffect(() => {
    if (prevPathnameRef.current === pathname) return;
    prevPathnameRef.current = pathname;
    requestScrollTriggerRefresh();
  }, [pathname]);

  const refresh = useCallback(() => {
    requestScrollTriggerRefresh();
  }, []);

  const scrollToSection = useCallback(
    (target: string | number, options?: ScrollToOptions) => {
      const instance = lenisRef.current;
      const duration = options?.duration ?? 1.4;
      const immediate = options?.immediate ?? false;
      const onComplete = options?.onComplete;

      if (typeof target === 'number') {
        activeJumpRef.current = null;
        if (instance) {
          instance.scrollTo(target, { duration, immediate, onComplete });
        } else {
          window.scrollTo({ top: target, behavior: immediate ? 'auto' : 'smooth' });
          onComplete?.();
        }
        return;
      }

      const rawId = target.startsWith('#') ? target.slice(1) : target;
      const cleanId = rawId === 'projects' && !document.getElementById('projects') ? 'archives' : rawId;
      const el = document.getElementById(cleanId);
      if (!el) {
        activeJumpRef.current = null;
        onComplete?.();
        return;
      }

      const trackCvDrift =
        !immediate &&
        (ANCHORED_SECTION_IDS.has(el.id) || el.id === 'archives');

      const targetY = measureSectionTargetY(el, options?.offset, false);

      if (instance) {
        if (trackCvDrift) {
          const jump: ActiveJumpState = {
            el,
            explicitOffset: options?.offset,
            aimedY: targetY,
            endTimeMs: performance.now() + duration * 1000,
            lastCheckMs: performance.now(),
            refreshedArchives: false,
            onComplete,
          };
          activeJumpRef.current = jump;

          instance.scrollTo(targetY, {
            duration,
            onComplete: () => {
              if (activeJumpRef.current === jump) {
                scheduleSettleCheck(instance, jump);
              }
            },
          });
        } else {
          activeJumpRef.current = null;
          instance.scrollTo(targetY, { duration, immediate, onComplete });
        }
      } else {
        activeJumpRef.current = null;
        window.scrollTo({ top: targetY, behavior: immediate ? 'auto' : 'smooth' });
        onComplete?.();
      }
    },
    [measureSectionTargetY, scheduleSettleCheck],
  );

  useEffect(() => {
    const handleAnchorClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a[href^="#"]') as HTMLAnchorElement | null;
      if (!anchor) return;

      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;

      const targetEl = document.getElementById(href.slice(1));
      if (!targetEl) return;

      event.preventDefault();
      scrollToSection(href, { duration: 1.4 });
    };

    document.addEventListener('click', handleAnchorClick);
    return () => document.removeEventListener('click', handleAnchorClick);
  }, [scrollToSection]);

  const value = useMemo(
    () => ({ lenis, scrollToSection, setLocked, refresh }),
    [lenis, scrollToSection, refresh],
  );

  return <SmoothScrollContext.Provider value={value}>{children}</SmoothScrollContext.Provider>;
}
