import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { usePreloader } from './PreloaderContext';

type RendererBackendLabel = 'WEBGPU' | 'WEBGL2';

export type PerformanceTier = 'high' | 'medium' | 'low';
export type PerformanceMode = 'auto' | PerformanceTier;

const SESSION_TIER_KEY = 'sujal_perf_tier';

interface PerformanceContextValue {
  tier: PerformanceTier;
  mode: PerformanceMode;
  isEvaluated: boolean;
  isAuto: boolean;
  fps: number;
  setManualTier: (nextMode: PerformanceMode) => void;
}

const PerformanceContext = createContext<PerformanceContextValue>({
  tier: 'high',
  mode: 'auto',
  isEvaluated: false,
  isAuto: true,
  fps: 60,
  setManualTier: () => {},
});

export function usePerformance() {
  return useContext(PerformanceContext);
}

function isValidTier(value: string | null): value is PerformanceTier {
  return value === 'high' || value === 'medium' || value === 'low';
}

function detectSoftwareRasterizer(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    if ('gpu' in navigator) return false;
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) return true;

    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) ?? '')
      : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /swiftshader|llvmpipe|software renderer/i.test(renderer);
  } catch {
    return false;
  }
}

function evaluateHardwareHeuristics(): PerformanceTier {
  if (typeof window === 'undefined') return 'high';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (reducedMotion || conn?.saveData) {
    return 'low';
  }

  if (detectSoftwareRasterizer()) {
    return 'low';
  }

  const isCoarse = window.matchMedia('(pointer: coarse)').matches;
  const cores = navigator.hardwareConcurrency ?? 8;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  if (isCoarse && (cores <= 4 || memory <= 4)) {
    return 'medium';
  }

  return 'high';
}

function evaluateInitialHeuristics(): { tier: PerformanceTier; mode: PerformanceMode } {
  if (typeof window === 'undefined') {
    return { tier: 'high', mode: 'auto' };
  }

  const params = new URLSearchParams(window.location.search);
  const urlTier = params.get('perf');
  if (isValidTier(urlTier)) {
    return { tier: urlTier, mode: urlTier };
  }

  try {
    const saved = window.sessionStorage.getItem(SESSION_TIER_KEY);
    if (isValidTier(saved)) {
      return { tier: saved, mode: saved };
    }
  } catch {
    // Ignore storage errors in restricted environments.
  }

  return { tier: evaluateHardwareHeuristics(), mode: 'auto' };
}

export function PerformanceProvider({ children }: { children: ReactNode }) {
  const { isPreloaderDone } = usePreloader();

  const [tier, setTier] = useState<PerformanceTier>('high');
  const [mode, setMode] = useState<PerformanceMode>('auto');
  const [isEvaluated, setIsEvaluated] = useState(false);
  const [isDebugMode, setIsDebugMode] = useState(false);

  const tierRef = useRef<PerformanceTier>('high');
  const isAutoRef = useRef(true);
  const fpsRef = useRef(60);
  const debugSpanRef = useRef<HTMLSpanElement | null>(null);
  const backendRef = useRef<RendererBackendLabel>(
    typeof navigator !== 'undefined' && 'gpu' in navigator ? 'WEBGPU' : 'WEBGL2',
  );

  useLayoutEffect(() => {
    const initial = evaluateInitialHeuristics();
    tierRef.current = initial.tier;
    isAutoRef.current = initial.mode === 'auto';
    document.documentElement.dataset.perfTier = initial.tier;

    setTier(initial.tier);
    setMode(initial.mode);
    setIsEvaluated(true);

    const params = new URLSearchParams(window.location.search);
    setIsDebugMode(params.get('perf') === 'debug');
  }, []);

  useEffect(() => {
    tierRef.current = tier;
    document.documentElement.dataset.perfTier = tier;
  }, [tier]);

  const setManualTier = useCallback((nextMode: PerformanceMode) => {
    if (nextMode === 'auto') {
      try {
        window.sessionStorage.removeItem(SESSION_TIER_KEY);
      } catch {
        // Ignore storage errors.
      }
      const next = evaluateHardwareHeuristics();
      isAutoRef.current = true;
      tierRef.current = next;
      setMode('auto');
      setTier(next);
      return;
    }

    try {
      window.sessionStorage.setItem(SESSION_TIER_KEY, nextMode);
    } catch {
      // Ignore storage errors.
    }
    isAutoRef.current = false;
    tierRef.current = nextMode;
    setMode(nextMode);
    setTier(nextMode);
  }, []);

  useEffect(() => {
    if (!isEvaluated || !isPreloaderDone) return;

    const shouldMonitor = (isAutoRef.current && tierRef.current !== 'low') || isDebugMode;
    if (!shouldMonitor) return;

    let cancelled = false;
    let rafId: number | null = null;
    let windowFrames = 0;
    let windowElapsedMs = 0;
    let lowStreak = 0;
    let lastNow = performance.now();
    let monitoringStarted = false;

    const updateDebugPill = (currentFps: number) => {
      if (!isDebugMode || !debugSpanRef.current) return;
      const backendText = tierRef.current === 'low' ? 'CSS' : backendRef.current;
      debugSpanRef.current.textContent = `${currentFps} FPS · ${tierRef.current.toUpperCase()} · ${backendText}`;
    };

    const onBackendChange = (event: Event) => {
      const nextBackend = (event as CustomEvent<RendererBackendLabel>).detail;
      if (nextBackend) {
        backendRef.current = nextBackend;
        updateDebugPill(fpsRef.current);
      }
    };

    const resetWindow = () => {
      windowFrames = 0;
      windowElapsedMs = 0;
      lastNow = performance.now();
    };

    const onVisibilityChange = () => {
      if (!document.hidden) {
        resetWindow();
        lowStreak = 0;
      }
    };

    const tick = (now: number) => {
      if (cancelled) return;

      const dtMs = now - lastNow;
      lastNow = now;

      const isPaused =
        document.hidden ||
        document.documentElement.dataset.routeTransitioning === '1' ||
        dtMs > 250;

      if (isPaused) {
        resetWindow();
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      windowFrames += 1;
      windowElapsedMs += dtMs;

      if (windowElapsedMs >= 1500) {
        const avgFps = Math.max(1, Math.round((windowFrames * 1000) / windowElapsedMs));
        fpsRef.current = avgFps;
        windowFrames = 0;
        windowElapsedMs = 0;

        if (isAutoRef.current) {
          if (tierRef.current === 'high') {
            if (avgFps < 38) {
              lowStreak += 1;
              if (lowStreak >= 2) {
                lowStreak = 0;
                tierRef.current = 'medium';
                setTier('medium');
              }
            } else {
              lowStreak = 0;
            }
          } else if (tierRef.current === 'medium') {
            if (avgFps < 24) {
              lowStreak += 1;
              if (lowStreak >= 2) {
                lowStreak = 0;
                tierRef.current = 'low';
                setTier('low');
              }
            } else {
              lowStreak = 0;
            }
          }
        }

        updateDebugPill(avgFps);
      }

      if ((isAutoRef.current && tierRef.current !== 'low') || isDebugMode) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    window.addEventListener('sujal:renderer-backend', onBackendChange);
    document.addEventListener('visibilitychange', onVisibilityChange);

    const graceTimer = window.setTimeout(() => {
      if (cancelled) return;
      monitoringStarted = true;
      resetWindow();
      updateDebugPill(fpsRef.current);
      rafId = window.requestAnimationFrame(tick);
    }, 2500);

    return () => {
      cancelled = true;
      window.clearTimeout(graceTimer);
      if (monitoringStarted && rafId !== null) {
        window.cancelAnimationFrame(rafId);
      } else if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('sujal:renderer-backend', onBackendChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [isEvaluated, isPreloaderDone, tier, mode, isDebugMode]);

  const value = useMemo(
    () => ({
      tier,
      mode,
      isEvaluated,
      isAuto: mode === 'auto',
      fps: fpsRef.current,
      setManualTier,
    }),
    [tier, mode, isEvaluated, setManualTier],
  );

  return (
    <PerformanceContext.Provider value={value}>
      {children}
      {isDebugMode && (
        <div
          aria-hidden="true"
          className="fixed bottom-4 left-4 z-[119] pointer-events-none rounded-full border border-white/15 bg-black/80 px-3 py-1.5 font-mono text-[10px] tabular-nums tracking-[0.16em] text-white/85 uppercase"
        >
          <span ref={debugSpanRef}>
            {`${fpsRef.current} FPS · ${tier.toUpperCase()} · ${
              tier === 'low' ? 'CSS' : backendRef.current
            }`}
          </span>
        </div>
      )}
    </PerformanceContext.Provider>
  );
}
