import {
  Suspense,
  createContext,
  lazy,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { scheduleScrollTriggerRefresh } from '../lib/gsapSetup';
import { useSmoothScroll } from './SmoothScrollContext';
import { useCommandPalette } from './CommandPaletteContext';
import { useCaseStudy } from './CaseStudyContext';
import { useSound } from './SoundContext';
import { usePerformance } from './PerformanceContext';

const LiquidRippleTransition = lazy(() => import('../components/LiquidRippleTransition'));

export interface RippleOriginPx {
  x: number;
  y: number;
}

export interface ActiveRippleTransition {
  id: number;
  targetHref: string;
  originUv: { x: number; y: number };
}

interface RouteTransitionContextValue {
  navigateWithRipple: (href: string, origin?: RippleOriginPx) => void;
  isTransitioning: boolean;
}

const RouteTransitionContext = createContext<RouteTransitionContextValue>({
  navigateWithRipple: () => {},
  isTransitioning: false,
});

export function useRouteTransition() {
  return useContext(RouteTransitionContext);
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    if ('gpu' in navigator) return true;
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export function RouteTransitionProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { lenis } = useSmoothScroll();
  const { isOpen: isPaletteOpen, closePalette } = useCommandPalette();
  const { activeCaseStudy, clearCaseStudy } = useCaseStudy();
  const { playPortalLock, playGlassClick } = useSound();
  const { tier } = usePerformance();

  const [activeTransition, setActiveTransition] = useState<ActiveRippleTransition | null>(null);
  const transitionIdRef = useRef(0);
  const isTransitioningRef = useRef(false);

  const commitRouteSwap = useCallback(
    (targetHref: string) => {
      navigate(targetHref);
      if (lenis) {
        (lenis as unknown as { scrollTo: (t: number, o: Record<string, unknown>) => void }).scrollTo(
          0,
          { immediate: true, force: true },
        );
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [lenis, navigate],
  );

  const completeTransition = useCallback(
    (targetHref: string) => {
      document.documentElement.dataset.routeTransitioning = '0';
      isTransitioningRef.current = false;
      setActiveTransition(null);
      requestAnimationFrame(() => {
        lenis?.start();
        if (targetHref === '/') {
          scheduleScrollTriggerRefresh();
        }
      });
    },
    [lenis],
  );

  const navigateWithRipple = useCallback(
    (href: string, origin?: RippleOriginPx) => {
      if (isTransitioningRef.current || href === pathname) return;

      if (isPaletteOpen) {
        closePalette({ restoreFocus: false, keepScrollLocked: true });
      }
      if (activeCaseStudy) {
        clearCaseStudy();
      }

      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const canRenderShader =
        !reducedMotion && tier !== 'low' && detectWebGLSupport();

      if (!canRenderShader) {
        const docWithVt = document as Document & {
          startViewTransition?: (cb: () => void) => { finished: Promise<void> };
        };

        if (typeof docWithVt.startViewTransition === 'function') {
          docWithVt.startViewTransition(() => {
            commitRouteSwap(href);
          });
        } else {
          commitRouteSwap(href);
        }

        if (href === '/') {
          requestAnimationFrame(() => scheduleScrollTriggerRefresh());
        }
        return;
      }

      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const originUv =
        origin && Number.isFinite(origin.x) && Number.isFinite(origin.y)
          ? {
              x: Math.min(1, Math.max(0, origin.x / vw)),
              y: 1 - Math.min(1, Math.max(0, origin.y / vh)),
            }
          : { x: 0.5, y: 0.5 };

      isTransitioningRef.current = true;
      document.documentElement.dataset.routeTransitioning = '1';
      lenis?.stop();
      playPortalLock();

      transitionIdRef.current += 1;
      setActiveTransition({
        id: transitionIdRef.current,
        targetHref: href,
        originUv,
      });
    },
    [
      activeCaseStudy,
      clearCaseStudy,
      closePalette,
      commitRouteSwap,
      isPaletteOpen,
      lenis,
      pathname,
      playPortalLock,
      tier,
    ],
  );

  const value = useMemo(
    () => ({
      navigateWithRipple,
      isTransitioning: activeTransition !== null,
    }),
    [navigateWithRipple, activeTransition],
  );

  return (
    <RouteTransitionContext.Provider value={value}>
      {children}
      {activeTransition && (
        <Suspense fallback={null}>
          <LiquidRippleTransition
            key={activeTransition.id}
            targetHref={activeTransition.targetHref}
            originUv={activeTransition.originUv}
            currentPathname={pathname}
            onRouteSwap={commitRouteSwap}
            onRevealStart={playGlassClick}
            onComplete={() => completeTransition(activeTransition.targetHref)}
          />
        </Suspense>
      )}
    </RouteTransitionContext.Provider>
  );
}
