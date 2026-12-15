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
import { GlassButton } from '@/components/liquid-glass';
import { setGlassPerformanceTier } from '../components/liquid-glass/engine';
import LiquidGlass from '../components/LiquidGlass';
import { usePreloader } from './PreloaderContext';

type RendererBackendLabel = 'WEBGPU' | 'WEBGL2';

export type PerformanceTier = 'high' | 'medium' | 'low';
export type PerformanceMode = 'auto' | PerformanceTier;

const STORAGE_TIER_KEY = 'sujal_perf_tier';
const SESSION_AUTO_TIER_KEY = 'sujal_auto_perf_tier';
const LAG_PROMPT_DISMISSED_KEY = 'sujal_lag_prompt_dismissed';

interface HardwareProbe {
  hasGraphics: boolean;
  isSoftwareRenderer: boolean;
  rendererName: string;
  cores: number;
  memoryGb: number;
}

interface PerformanceContextValue {
  tier: PerformanceTier;
  mode: PerformanceMode;
  isEvaluated: boolean;
  isAuto: boolean;
  fps: number;
  setManualTier: (nextMode: PerformanceMode) => void;
}

const PerformanceContext = createContext<PerformanceContextValue>({
  tier: 'medium',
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

let cachedHardwareProbe: HardwareProbe | null = null;

function probeHardware(): HardwareProbe {
  if (cachedHardwareProbe) return cachedHardwareProbe;
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return {
      hasGraphics: false,
      isSoftwareRenderer: false,
      rendererName: '',
      cores: 4,
      memoryGb: 4,
    };
  }

  let hasGraphics = 'gpu' in navigator;
  let rendererName = '';
  let isSoftwareRenderer = false;

  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (gl) {
      hasGraphics = true;
      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      const rawRenderer = debugInfo
        ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
        : String(gl.getParameter(gl.RENDERER) || '');
      rendererName = rawRenderer;
      isSoftwareRenderer = /swiftshader|llvmpipe|softpipe|mesa offscreen|microsoft basic render|lavapipe/i.test(
        rawRenderer,
      );
    }
  } catch {
  }

  const nav = navigator as Navigator & { deviceMemory?: number };
  cachedHardwareProbe = {
    hasGraphics,
    isSoftwareRenderer,
    rendererName,
    cores: typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : 4,
    memoryGb: typeof nav.deviceMemory === 'number' ? nav.deviceMemory : 4,
  };
  return cachedHardwareProbe;
}

function readSessionAutoTier(): PerformanceTier | null {
  try {
    const saved = window.sessionStorage.getItem(SESSION_AUTO_TIER_KEY);
    return isValidTier(saved) ? saved : null;
  } catch {
    return null;
  }
}

function writeSessionAutoTier(next: PerformanceTier): void {
  try {
    window.sessionStorage.setItem(SESSION_AUTO_TIER_KEY, next);
  } catch {
  }
}

function evaluateInitialBoot(): { tier: PerformanceTier; mode: PerformanceMode } {
  if (typeof window === 'undefined') {
    return { tier: 'medium', mode: 'auto' };
  }

  const params = new URLSearchParams(window.location.search);
  const urlTier = params.get('perf');
  if (isValidTier(urlTier)) {
    return { tier: urlTier, mode: urlTier };
  }

  try {
    const saved = window.localStorage.getItem(STORAGE_TIER_KEY);
    if (isValidTier(saved)) {
      return { tier: saved, mode: saved };
    }
  } catch {
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hw = probeHardware();
  if (reducedMotion || !hw.hasGraphics) {
    return { tier: 'low', mode: 'auto' };
  }

  // Always start in medium during initial boot so main thread & GPU stay free for sub-1s LCP
  return { tier: 'medium', mode: 'auto' };
}

function isLagPromptDismissedForSession(): boolean {
  try {
    return window.sessionStorage.getItem(LAG_PROMPT_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

export function PerformanceProvider({ children }: { children: ReactNode }) {
  const { isPreloaderDone } = usePreloader();

  const [tier, setTier] = useState<PerformanceTier>('medium');
  const [mode, setMode] = useState<PerformanceMode>('auto');
  const [isEvaluated, setIsEvaluated] = useState(false);
  const [isDebugMode, setIsDebugMode] = useState(false);
  const [showLagPrompt, setShowLagPrompt] = useState(false);

  const tierRef = useRef<PerformanceTier>('medium');
  const isAutoRef = useRef(true);
  const fpsRef = useRef(60);
  const debugSpanRef = useRef<HTMLSpanElement | null>(null);
  const promptTriggeredRef = useRef(false);
  const backendRef = useRef<RendererBackendLabel>(
    typeof navigator !== 'undefined' && 'gpu' in navigator ? 'WEBGPU' : 'WEBGL2',
  );

  useLayoutEffect(() => {
    const initial = evaluateInitialBoot();
    tierRef.current = initial.tier;
    isAutoRef.current = initial.mode === 'auto';
    document.documentElement.dataset.perfTier = initial.tier;
    setGlassPerformanceTier(initial.tier);

    setTier(initial.tier);
    setMode(initial.mode);
    setIsEvaluated(true);

    const params = new URLSearchParams(window.location.search);
    setIsDebugMode(params.get('perf') === 'debug');
  }, []);

  useEffect(() => {
    tierRef.current = tier;
    document.documentElement.dataset.perfTier = tier;
    setGlassPerformanceTier(tier);
    if (tier !== 'high') {
      setShowLagPrompt(false);
    }
  }, [tier]);

  const setManualTier = useCallback((nextMode: PerformanceMode) => {
    if (nextMode === 'auto') {
      try {
        window.localStorage.removeItem(STORAGE_TIER_KEY);
        window.sessionStorage.removeItem(SESSION_AUTO_TIER_KEY);
      } catch {
      }
      const hw = probeHardware();
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const next: PerformanceTier = reducedMotion || !hw.hasGraphics ? 'low' : 'medium';
      isAutoRef.current = true;
      tierRef.current = next;
      setMode('auto');
      setTier(next);
      return;
    }

    try {
      window.localStorage.setItem(STORAGE_TIER_KEY, nextMode);
    } catch {
    }
    isAutoRef.current = false;
    tierRef.current = nextMode;
    setMode(nextMode);
    setTier(nextMode);
    if (nextMode !== 'high') {
      setShowLagPrompt(false);
    }
  }, []);

  const handleSwitchToMedium = useCallback(() => {
    promptTriggeredRef.current = true;
    setShowLagPrompt(false);
    setManualTier('medium');
  }, [setManualTier]);

  const handleKeepHigh = useCallback(() => {
    promptTriggeredRef.current = true;
    setShowLagPrompt(false);
    try {
      window.sessionStorage.setItem(LAG_PROMPT_DISMISSED_KEY, '1');
    } catch {
    }
  }, []);

  useEffect(() => {
    if (!isEvaluated || !isPreloaderDone) return;
    if (tierRef.current === 'low' && !isDebugMode) return;

    let cancelled = false;
    let rafId: number | null = null;
    const hw = probeHardware();
    const sessionAuto = readSessionAutoTier();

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

    window.addEventListener('sujal:renderer-backend', onBackendChange);

    // Phase A: Fast non-blocking frame-pacing check (~650ms after boot settle) to upgrade medium -> high
    let upgradeProbeStarted = false;
    let upgradeSamples = 0;
    let upgradeElapsedMs = 0;
    let upgradeLastNow = performance.now();

    // If session already settled on 'high' cleanly and hardware isn't constrained, promote immediately after initial paint (~620ms)
    const shouldAutoUpgrade =
      isAutoRef.current &&
      tierRef.current === 'medium' &&
      !hw.isSoftwareRenderer &&
      sessionAuto !== 'medium';

    const canRunMonitor =
      isDebugMode ||
      shouldAutoUpgrade ||
      tierRef.current === 'high';

    if (!canRunMonitor) {
      return () => {
        window.removeEventListener('sujal:renderer-backend', onBackendChange);
      };
    }

    let windowFrames = 0;
    let windowElapsedMs = 0;
    let lowFpsDurationMs = 0;
    let lastNow = performance.now();

    const resetWindow = () => {
      windowFrames = 0;
      windowElapsedMs = 0;
      lastNow = performance.now();
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        resetWindow();
        lowFpsDurationMs = 0;
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const monitorTick = (now: number) => {
      if (cancelled) return;

      const dtMs = now - lastNow;
      lastNow = now;

      const isIgnored =
        document.visibilityState !== 'visible' ||
        document.hidden ||
        document.documentElement.dataset.routeTransitioning === '1' ||
        dtMs > 300;

      if (isIgnored) {
        resetWindow();
        lowFpsDurationMs = 0;
        rafId = window.requestAnimationFrame(monitorTick);
        return;
      }

      windowFrames += 1;
      windowElapsedMs += dtMs;

      if (windowElapsedMs >= 900) {
        const avgFps = Math.max(1, Math.round((windowFrames * 1000) / windowElapsedMs));
        fpsRef.current = avgFps;
        const measuredSpan = windowElapsedMs;
        windowFrames = 0;
        windowElapsedMs = 0;

        if (tierRef.current === 'high') {
          if (avgFps < 42) {
            lowFpsDurationMs += measuredSpan;
            if (isAutoRef.current && lowFpsDurationMs >= 1800) {
              // Seamless step back down to medium; persist for session so no oscillation occurs
              writeSessionAutoTier('medium');
              tierRef.current = 'medium';
              setTier('medium');
              lowFpsDurationMs = 0;
            } else if (
              !isAutoRef.current &&
              avgFps < 24 &&
              lowFpsDurationMs >= 2700 &&
              !promptTriggeredRef.current &&
              !isLagPromptDismissedForSession()
            ) {
              promptTriggeredRef.current = true;
              setShowLagPrompt(true);
            }
          } else {
            lowFpsDurationMs = 0;
          }
        }

        updateDebugPill(avgFps);
      }

      if (isDebugMode || tierRef.current === 'high') {
        rafId = window.requestAnimationFrame(monitorTick);
      }
    };

    const probeTick = (now: number) => {
      if (cancelled) return;

      if (!upgradeProbeStarted) {
        upgradeProbeStarted = true;
        upgradeLastNow = now;
        rafId = window.requestAnimationFrame(probeTick);
        return;
      }

      const dtMs = now - upgradeLastNow;
      upgradeLastNow = now;

      if (document.visibilityState !== 'visible' || document.hidden || dtMs > 250) {
        rafId = window.requestAnimationFrame(probeTick);
        return;
      }

      upgradeSamples += 1;
      upgradeElapsedMs += dtMs;

      if (upgradeSamples >= 24) {
        const probeFps = upgradeElapsedMs > 0 ? Math.round((upgradeSamples * 1000) / upgradeElapsedMs) : 60;
        fpsRef.current = probeFps;
        if (probeFps >= 50 && !hw.isSoftwareRenderer) {
          writeSessionAutoTier('high');
          tierRef.current = 'high';
          setTier('high');
          resetWindow();
          updateDebugPill(probeFps);
          rafId = window.requestAnimationFrame(monitorTick);
        } else {
          writeSessionAutoTier('medium');
          updateDebugPill(probeFps);
        }
        return;
      }

      rafId = window.requestAnimationFrame(probeTick);
    };

    let timerId: number;
    if (shouldAutoUpgrade) {
      // Wait ~650ms for initial Hero paint + browser settle before 24-frame pacing check (~400ms)
      timerId = window.setTimeout(() => {
        if (cancelled) return;
        rafId = window.requestAnimationFrame(probeTick);
      }, 650);
    } else {
      timerId = window.setTimeout(() => {
        if (cancelled) return;
        resetWindow();
        updateDebugPill(fpsRef.current);
        if (isDebugMode || tierRef.current === 'high') {
          rafId = window.requestAnimationFrame(monitorTick);
        }
      }, 2200);
    }

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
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

      {showLagPrompt && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[120] w-[calc(100vw-2rem)] max-w-md pointer-events-auto"
        >
          <LiquidGlass
            variant="strong"
            shape="rounded"
            className="rounded-2xl px-4 py-3.5 shadow-[0_24px_70px_rgba(0,0,0,0.82)] flex flex-col gap-3 border border-white/15 bg-[#080A0F]/85 backdrop-blur-xl"
          >
            <div className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-1.5 h-2 w-2 rounded-full bg-teal-400 shrink-0"
              />
              <p className="text-xs sm:text-[13px] text-white/90 font-body leading-snug">
                Heavy 3D graphics detected on this device.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <GlassButton
                size="sm"
                tint={0.3}
                onClick={handleKeepHigh}
                className="text-white/80 hover:text-white text-xs"
              >
                Keep High
              </GlassButton>
              <GlassButton
                size="sm"
                material="tinted"
                onClick={handleSwitchToMedium}
                className="bg-white text-black font-medium text-xs"
              >
                Switch to Medium
              </GlassButton>
            </div>
          </LiquidGlass>
        </div>
      )}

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
