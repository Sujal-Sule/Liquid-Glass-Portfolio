import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type gsap from 'gsap';
import { loadGsap } from '../lib/gsap';
import { usePerformance } from '../context/PerformanceContext';

export interface UseLiquidTiltOptions {
  maxTilt?: number;
  perspective?: number;
  disableTransform?: boolean;
  microParallaxSelector?: string;
  microParallaxPx?: number;
  onTiltUpdate?: (nx: number, ny: number, active: number) => void;
}

interface LightProxy {
  nx: number;
  ny: number;
  active: number;
}

function canEnableTilt(): boolean {
  if (typeof window === 'undefined') return false;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return finePointer && !reducedMotion;
}

export function useLiquidTilt<T extends HTMLElement = HTMLDivElement>(
  options: UseLiquidTiltOptions = {},
) {
  const {
    maxTilt = 4,
    perspective = 1100,
    disableTransform = false,
    microParallaxSelector,
    microParallaxPx = 4,
    onTiltUpdate,
  } = options;

  const ref = useRef<T | null>(null);
  const rectRef = useRef<DOMRect | null>(null);
  const onTiltUpdateRef = useRef(onTiltUpdate);
  onTiltUpdateRef.current = onTiltUpdate;

  const { tier } = usePerformance();
  const [deviceSupported, setDeviceSupported] = useState(false);
  const enabled = deviceSupported && tier !== 'low';

  const controlsRef = useRef<{
    rotateXTo?: gsap.QuickToFunc;
    rotateYTo?: gsap.QuickToFunc;
    nxTo?: gsap.QuickToFunc;
    nyTo?: gsap.QuickToFunc;
    activeTo?: gsap.QuickToFunc;
    microSetters: Array<{ xTo: gsap.QuickToFunc; yTo: gsap.QuickToFunc }>;
    proxy: LightProxy;
    syncOptics: () => void;
  } | null>(null);

  useEffect(() => {
    const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setDeviceSupported(canEnableTilt());
    update();
    pointerQuery.addEventListener('change', update);
    motionQuery.addEventListener('change', update);
    return () => {
      pointerQuery.removeEventListener('change', update);
      motionQuery.removeEventListener('change', update);
    };
  }, []);

  const controlsPromiseRef = useRef<Promise<void> | null>(null);
  const ensureTiltControls = useCallback(async () => {
    const el = ref.current;
    if (!el || !enabled || controlsRef.current) return;
    if (controlsPromiseRef.current) {
      await controlsPromiseRef.current;
      return;
    }

    const promise = (async () => {
      const { gsap: gsapLib } = await loadGsap();
      const nodeEl = ref.current;
      if (!nodeEl || !enabled) return;

      const proxy: LightProxy = { nx: 0, ny: 0, active: 0 };

      const syncOptics = () => {
        const node = ref.current;
        if (!node) return;
        const angleDeg = Math.atan2(proxy.ny, proxy.nx) * (180 / Math.PI) + 135;
        const glintX = 50 - proxy.nx * 42;
        const glintY = 50 - proxy.ny * 42;

        node.style.setProperty('--rim-angle', `${angleDeg.toFixed(2)}deg`);
        node.style.setProperty('--glint-x', `${glintX.toFixed(2)}%`);
        node.style.setProperty('--glint-y', `${glintY.toFixed(2)}%`);
        node.style.setProperty('--tilt-active', proxy.active.toFixed(3));

        onTiltUpdateRef.current?.(proxy.nx, proxy.ny, proxy.active);
      };

      if (!disableTransform) {
        gsapLib.set(nodeEl, {
          transformPerspective: perspective,
          transformOrigin: 'center center',
          force3D: true,
        });
      }

      const rotateXTo = disableTransform
        ? undefined
        : gsapLib.quickTo(nodeEl, 'rotateX', { duration: 0.45, ease: 'power3.out', force3D: true });
      const rotateYTo = disableTransform
        ? undefined
        : gsapLib.quickTo(nodeEl, 'rotateY', { duration: 0.45, ease: 'power3.out', force3D: true });

      const nxTo = gsapLib.quickTo(proxy, 'nx', {
        duration: 0.45,
        ease: 'power3.out',
        onUpdate: syncOptics,
      });
      const nyTo = gsapLib.quickTo(proxy, 'ny', {
        duration: 0.45,
        ease: 'power3.out',
        onUpdate: syncOptics,
      });
      const activeTo = gsapLib.quickTo(proxy, 'active', {
        duration: 0.45,
        ease: 'power3.out',
        onUpdate: syncOptics,
      });

      const microSetters: Array<{ xTo: gsap.QuickToFunc; yTo: gsap.QuickToFunc }> = [];
      if (microParallaxSelector && !disableTransform) {
        const targets = nodeEl.querySelectorAll<HTMLElement>(microParallaxSelector);
        targets.forEach((target) => {
          microSetters.push({
            xTo: gsapLib.quickTo(target, 'x', { duration: 0.45, ease: 'power3.out', force3D: true }),
            yTo: gsapLib.quickTo(target, 'y', { duration: 0.45, ease: 'power3.out', force3D: true }),
          });
        });
      }

      controlsRef.current = {
        rotateXTo,
        rotateYTo,
        nxTo,
        nyTo,
        activeTo,
        microSetters,
        proxy,
        syncOptics,
      };
    })();

    controlsPromiseRef.current = promise;
    try {
      await promise;
    } finally {
      if (controlsPromiseRef.current === promise) {
        controlsPromiseRef.current = null;
      }
    }
  }, [enabled, disableTransform, perspective, microParallaxSelector]);

  useEffect(() => {
    if (!enabled) {
      controlsRef.current = null;
      return;
    }

    const clearRect = () => {
      rectRef.current = null;
    };
    window.addEventListener('scroll', clearRect, { passive: true });
    window.addEventListener('resize', clearRect, { passive: true });

    return () => {
      window.removeEventListener('scroll', clearRect);
      window.removeEventListener('resize', clearRect);
      controlsRef.current = null;
    };
  }, [enabled]);

  const onPointerEnter = useCallback(
    (e: ReactPointerEvent<T>) => {
      if (!enabled || e.pointerType === 'touch') return;
      const el = ref.current;
      if (!el) return;
      rectRef.current = el.getBoundingClientRect();
      if (!disableTransform) {
        el.style.willChange = 'transform';
      }
      void ensureTiltControls();
    },
    [enabled, disableTransform, ensureTiltControls],
  );

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<T>) => {
      if (!enabled || e.pointerType === 'touch') return;
      const el = ref.current;
      const controls = controlsRef.current;
      if (!el || !controls) return;

      const rect = rectRef.current ?? el.getBoundingClientRect();
      rectRef.current = rect;
      if (rect.width === 0 || rect.height === 0) return;

      const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));

      if (controls.rotateXTo && controls.rotateYTo) {
        controls.rotateXTo.tween.duration(0.45);
        controls.rotateYTo.tween.duration(0.45);
        controls.rotateXTo(-ny * maxTilt);
        controls.rotateYTo(nx * maxTilt);
      }

      if (controls.nxTo && controls.nyTo && controls.activeTo) {
        controls.nxTo.tween.duration(0.45);
        controls.nyTo.tween.duration(0.45);
        controls.activeTo.tween.duration(0.45);
        controls.nxTo(nx);
        controls.nyTo(ny);
        controls.activeTo(1);
      }

      controls.microSetters.forEach(({ xTo, yTo }) => {
        xTo.tween.duration(0.45);
        yTo.tween.duration(0.45);
        xTo(-nx * microParallaxPx);
        yTo(-ny * microParallaxPx);
      });
    },
    [enabled, maxTilt, microParallaxPx],
  );

  const onPointerLeave = useCallback(() => {
    if (!enabled) return;
    const el = ref.current;
    const controls = controlsRef.current;
    if (!el || !controls) return;

    rectRef.current = null;

    if (controls.rotateXTo && controls.rotateYTo) {
      controls.rotateXTo.tween.duration(0.7);
      controls.rotateYTo.tween.duration(0.7);
      controls.rotateXTo(0);
      controls.rotateYTo(0);
    }

    if (controls.nxTo && controls.nyTo && controls.activeTo) {
      controls.nxTo.tween.duration(0.7);
      controls.nyTo.tween.duration(0.7);
      controls.activeTo.tween.duration(0.7);
      controls.nxTo(0);
      controls.nyTo(0);
      controls.activeTo(0);
    }

    controls.microSetters.forEach(({ xTo, yTo }) => {
      xTo.tween.duration(0.7);
      yTo.tween.duration(0.7);
      xTo(0);
      yTo(0);
    });

    if (!disableTransform) {
      setTimeout(() => {
        if (ref.current && controlsRef.current?.proxy.active === 0) {
          ref.current.style.willChange = 'auto';
        }
      }, 720);
    }
  }, [enabled, disableTransform]);

  const handlers = useMemo(
    () =>
      enabled
        ? {
            onPointerEnter,
            onPointerMove,
            onPointerLeave,
          }
        : {},
    [enabled, onPointerEnter, onPointerMove, onPointerLeave],
  );

  return { ref, handlers, enabled };
}
