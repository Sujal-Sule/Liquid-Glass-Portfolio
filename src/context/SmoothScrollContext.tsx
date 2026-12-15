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
import { gsap, ScrollTrigger, scheduleScrollTriggerRefresh } from '../lib/gsapSetup';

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
  const [locked, setLocked] = useState(false);
  const prevLockedRef = useRef(false);
  const { pathname } = useLocation();
  const prevPathnameRef = useRef(pathname);

  useEffect(() => {
    let cancelled = false;
    let instance: Lenis | null = null;
    let updateTicker: ((time: number) => void) | null = null;
    let handleRefresh: (() => void) | null = null;

    const initLenis = () => {
      if (cancelled) return;
      instance = new Lenis({
        lerp: 0.08,
        duration: 1.2,
        smoothWheel: true,
        wheelMultiplier: 0.9,
      });

      lenisRef.current = instance;
      setLenis(instance);

      instance.on('scroll', ScrollTrigger.update);

      updateTicker = (time: number) => {
        instance?.raf(time * 1000);
      };

      gsap.ticker.add(updateTicker);
      gsap.ticker.lagSmoothing(0);

      handleRefresh = () => scheduleScrollTriggerRefresh();
      window.addEventListener('load', handleRefresh);

      if (document.fonts?.ready) {
        document.fonts.ready.then(() => {
          if (!cancelled) {
            scheduleScrollTriggerRefresh();
          }
        });
      }
    };

    const rafId = window.requestAnimationFrame(initLenis);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      if (handleRefresh) window.removeEventListener('load', handleRefresh);
      if (updateTicker) gsap.ticker.remove(updateTicker);
      if (instance) {
        instance.off('scroll', ScrollTrigger.update);
        instance.destroy();
      }
      lenisRef.current = null;
      setLenis(null);
    };
  }, []);

  useEffect(() => {
    const instance = lenisRef.current;
    const wasLocked = prevLockedRef.current;
    prevLockedRef.current = locked;
    if (!instance) return;

    if (locked) {
      instance.stop();
    } else if (wasLocked) {
      instance.start();
      scheduleScrollTriggerRefresh();
    }
  }, [locked]);

  useEffect(() => {
    if (prevPathnameRef.current === pathname) return;
    prevPathnameRef.current = pathname;
    scheduleScrollTriggerRefresh();
  }, [pathname]);

  const refresh = useCallback(() => {
    scheduleScrollTriggerRefresh();
  }, []);

  const resolveSpecialTarget = useCallback((el: HTMLElement): { y: number } | null => {
    if (el.id === 'portfolio') {
      return { y: 0 };
    }

    const isDesktop = window.matchMedia('(min-width: 1024px)').matches;
    if (!isDesktop) return null;

    if (el.id === 'expertise') {
      const scrollable = el.offsetHeight - window.innerHeight;
      if (scrollable > 40) {
        const rectTop = el.getBoundingClientRect().top + window.scrollY;
        return { y: rectTop + scrollable };
      }
    }

    if (el.id === 'archives') {
      const horizontalTrigger = ScrollTrigger.getById('projects-horizontal');
      if (horizontalTrigger) {
        return { y: horizontalTrigger.start };
      }
      const rectTop = el.getBoundingClientRect().top + window.scrollY;
      return { y: rectTop };
    }

    return null;
  }, []);

  const scrollToSection = useCallback(
    (target: string | number, options?: ScrollToOptions) => {
      const instance = lenisRef.current;
      const duration = options?.duration ?? 1.4;
      const offset = options?.offset ?? -40;
      const immediate = options?.immediate ?? false;
      const onComplete = options?.onComplete;

      if (typeof target === 'number') {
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
        onComplete?.();
        return;
      }

      const special = resolveSpecialTarget(el);

      if (instance) {
        if (special !== null) {
          instance.scrollTo(special.y, { duration, immediate, onComplete });
        } else {
          instance.scrollTo(el, { offset, duration, immediate, onComplete });
        }
      } else {
        const y = special ? special.y : el.getBoundingClientRect().top + window.scrollY + offset;
        window.scrollTo({ top: Math.max(0, y), behavior: immediate ? 'auto' : 'smooth' });
        onComplete?.();
      }
    },
    [resolveSpecialTarget],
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
      scrollToSection(href, { offset: -40, duration: 1.4 });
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
