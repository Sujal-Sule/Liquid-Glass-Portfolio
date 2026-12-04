import {
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ElementType,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { useLiquidTilt, type UseLiquidTiltOptions } from '../hooks/useLiquidTilt';
import { usePerformance } from '../context/PerformanceContext';

export type LiquidGlassVariant = 'default' | 'strong' | 'sheet';
export type LiquidGlassShape = 'auto' | 'pill' | 'circle' | 'rounded';
export type LiquidGlassRefraction = 'edge' | 'hover' | 'none';

export interface LiquidGlassOwnProps<T extends ElementType = 'div'> {
  as?: T;
  variant?: LiquidGlassVariant;
  shape?: LiquidGlassShape;
  refraction?: LiquidGlassRefraction;
  glint?: boolean;
  interactive?: boolean;
  magnetic?: boolean;
  sheen?: boolean;
  magneticMaxPx?: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export type LiquidGlassProps<T extends ElementType = 'div'> =
  LiquidGlassOwnProps<T> &
    Omit<ComponentPropsWithoutRef<T>, keyof LiquidGlassOwnProps<T>>;

let cachedRefractionSupport: boolean | null = null;
let cachedPointerSupport: boolean | null = null;

function detectOpticalRefractionSupport(): boolean {
  if (cachedRefractionSupport !== null) return cachedRefractionSupport;
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  const ua = navigator.userAgent;
  const isChromium =
    (/Chrome|Chromium|Edg/i.test(ua) && !/OPR|Opera/i.test(ua)) ||
    'chrome' in window ||
    'brave' in navigator;
  const isMobile =
    /Android|iPhone|iPad|iPod|Mobile/i.test(ua) ||
    window.matchMedia('(pointer: coarse)').matches;
  const supportsBackdrop =
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('backdrop-filter', 'blur(1px)');

  cachedRefractionSupport = isChromium && !isMobile && supportsBackdrop;
  return cachedRefractionSupport;
}

function detectPointerEffectsSupport(): boolean {
  if (cachedPointerSupport !== null) return cachedPointerSupport;
  if (typeof window === 'undefined') return false;
  const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isCoarse = window.matchMedia('(pointer: coarse)').matches;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  cachedPointerSupport = hasFinePointer && !isCoarse && !prefersReduced;
  return cachedPointerSupport;
}

export function useMagneticPull<T extends HTMLElement = HTMLButtonElement>(maxPx = 5) {
  const ref = useRef<T | null>(null);
  const rectRef = useRef<DOMRect | null>(null);
  const latestRef = useRef<{ x: number; y: number } | null>(null);
  const rafRef = useRef<number | null>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    setEnabled(detectPointerEffectsSupport());
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const clearRect = () => {
      rectRef.current = null;
    };
    window.addEventListener('scroll', clearRect, { passive: true });
    window.addEventListener('resize', clearRect, { passive: true });
    return () => {
      window.removeEventListener('scroll', clearRect);
      window.removeEventListener('resize', clearRect);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [enabled]);

  const updatePull = (clientX: number, clientY: number) => {
    const el = ref.current;
    if (!el) return;
    const rect = rectRef.current ?? el.getBoundingClientRect();
    rectRef.current = rect;
    const hw = rect.width / 2 || 1;
    const hh = rect.height / 2 || 1;
    const nx = Math.max(-1, Math.min(1, (clientX - (rect.left + hw)) / hw));
    const ny = Math.max(-1, Math.min(1, (clientY - (rect.top + hh)) / hh));
    el.style.setProperty('--lg-pull-x', `${(nx * maxPx).toFixed(2)}px`);
    el.style.setProperty('--lg-pull-y', `${(ny * maxPx).toFixed(2)}px`);
  };

  const onPointerEnter = (e: ReactPointerEvent<T>) => {
    if (!enabled || e.pointerType === 'touch' || !ref.current) return;
    rectRef.current = ref.current.getBoundingClientRect();
    updatePull(e.clientX, e.clientY);
  };

  const onPointerMove = (e: ReactPointerEvent<T>) => {
    if (!enabled || e.pointerType === 'touch') return;
    latestRef.current = { x: e.clientX, y: e.clientY };
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        if (latestRef.current) {
          updatePull(latestRef.current.x, latestRef.current.y);
        }
      });
    }
  };

  const onPointerLeave = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (ref.current) {
      ref.current.style.setProperty('--lg-pull-x', '0px');
      ref.current.style.setProperty('--lg-pull-y', '0px');
    }
  };

  return {
    ref,
    enabled,
    handlers: { onPointerEnter, onPointerMove, onPointerLeave },
  };
}

export default function LiquidGlass<T extends ElementType = 'div'>({
  as,
  variant = 'default',
  shape = 'auto',
  refraction = 'edge',
  glint = true,
  interactive,
  magnetic = false,
  sheen,
  magneticMaxPx = 5,
  className = '',
  style,
  children,
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  ...rest
}: LiquidGlassProps<T>) {
  const Component = (as || 'div') as ElementType;
  const hostRef = useRef<HTMLElement | null>(null);
  const rectRef = useRef<DOMRect | null>(null);
  const latestPointerRef = useRef<{ x: number; y: number } | null>(null);
  const rafIdRef = useRef<number | null>(null);

  const [refractionSupported, setRefractionSupported] = useState(false);
  const [pointerSupported, setPointerSupported] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    setRefractionSupported(detectOpticalRefractionSupport());
    setPointerSupported(detectPointerEffectsSupport());
  }, []);

  const { tier } = usePerformance();
  const isInteractive = interactive ?? variant !== 'sheet';
  const isSheenEnabled = sheen ?? isInteractive;
  const isRefractionEnabled =
    tier === 'high' &&
    refractionSupported &&
    (refraction === 'edge' || (refraction === 'hover' && isHovered));
  const isGlintEnabled = glint && pointerSupported;
  const isMagneticEnabled = magnetic && pointerSupported;
  const trackPointer = isGlintEnabled || isMagneticEnabled;

  useEffect(() => {
    if (!trackPointer) return;
    const invalidateRect = () => {
      rectRef.current = null;
    };
    window.addEventListener('scroll', invalidateRect, { passive: true });
    window.addEventListener('resize', invalidateRect, { passive: true });
    return () => {
      window.removeEventListener('scroll', invalidateRect);
      window.removeEventListener('resize', invalidateRect);
    };
  }, [trackPointer]);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  const applyPointerEffects = (clientX: number, clientY: number) => {
    const el = hostRef.current;
    if (!el) return;
    const rect = rectRef.current ?? el.getBoundingClientRect();
    rectRef.current = rect;
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;

    if (isGlintEnabled) {
      el.style.setProperty('--mouse-x', `${localX.toFixed(1)}px`);
      el.style.setProperty('--mouse-y', `${localY.toFixed(1)}px`);
    }

    if (isMagneticEnabled) {
      const hw = rect.width / 2 || 1;
      const hh = rect.height / 2 || 1;
      const nx = Math.max(-1, Math.min(1, (localX - hw) / hw));
      const ny = Math.max(-1, Math.min(1, (localY - hh) / hh));
      el.style.setProperty('--lg-pull-x', `${(nx * magneticMaxPx).toFixed(2)}px`);
      el.style.setProperty('--lg-pull-y', `${(ny * magneticMaxPx).toFixed(2)}px`);
    }
  };

  const handlePointerEnter = (e: ReactPointerEvent<HTMLElement>) => {
    if (refraction === 'hover' && e.pointerType !== 'touch') {
      setIsHovered(true);
    }
    if (trackPointer && e.pointerType !== 'touch') {
      const el = hostRef.current;
      if (el) {
        rectRef.current = el.getBoundingClientRect();
        applyPointerEffects(e.clientX, e.clientY);
        if (isGlintEnabled) el.setAttribute('data-glint-active', 'true');
      }
    }
    if (typeof onPointerEnter === 'function') {
      (onPointerEnter as (ev: ReactPointerEvent<HTMLElement>) => void)(e);
    }
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (trackPointer && e.pointerType !== 'touch') {
      latestPointerRef.current = { x: e.clientX, y: e.clientY };
      if (rafIdRef.current === null) {
        rafIdRef.current = requestAnimationFrame(() => {
          rafIdRef.current = null;
          const pt = latestPointerRef.current;
          if (!pt) return;
          applyPointerEffects(pt.x, pt.y);
          if (isGlintEnabled) hostRef.current?.setAttribute('data-glint-active', 'true');
        });
      }
    }
    if (typeof onPointerMove === 'function') {
      (onPointerMove as (ev: ReactPointerEvent<HTMLElement>) => void)(e);
    }
  };

  const handlePointerLeave = (e: ReactPointerEvent<HTMLElement>) => {
    if (refraction === 'hover') {
      setIsHovered(false);
    }
    if (trackPointer) {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      if (hostRef.current) {
        hostRef.current.removeAttribute('data-glint-active');
        if (isMagneticEnabled) {
          hostRef.current.style.setProperty('--lg-pull-x', '0px');
          hostRef.current.style.setProperty('--lg-pull-y', '0px');
        }
      }
    }
    if (typeof onPointerLeave === 'function') {
      (onPointerLeave as (ev: ReactPointerEvent<HTMLElement>) => void)(e);
    }
  };

  const baseGlassClass =
    variant === 'sheet'
      ? 'liquid-glass-sheet'
      : variant === 'strong'
        ? 'liquid-glass-strong'
        : 'liquid-glass';

  const opticalBackdrop =
    variant === 'sheet'
      ? 'url(#apple-liquid-refract-thin) blur(2px) saturate(160%) brightness(1.08)'
      : 'url(#apple-liquid-refract) blur(1.5px) saturate(185%) brightness(1.12)';

  const mergedStyle: CSSProperties = {
    ...style,
    ...(isRefractionEnabled
      ? {
          backdropFilter: opticalBackdrop,
          WebkitBackdropFilter: opticalBackdrop,
        }
      : undefined),
  };

  return (
    <Component
      ref={hostRef}
      data-liquid-glass=""
      data-shape={shape}
      data-refraction={isRefractionEnabled ? 'optical' : 'fallback'}
      data-glint={isGlintEnabled ? 'enabled' : 'disabled'}
      data-interactive={isInteractive ? 'true' : 'false'}
      data-magnetic={isMagneticEnabled ? 'enabled' : 'disabled'}
      data-sheen={isSheenEnabled ? 'enabled' : 'disabled'}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`${baseGlassClass} ${className}`.trim()}
      style={mergedStyle}
      {...rest}
    >
      {isInteractive && <span aria-hidden="true" className="liquid-glass-fresnel" />}
      {isSheenEnabled && <span aria-hidden="true" className="liquid-glass-sheen" />}
      {children}
    </Component>
  );
}

interface LiquidTiltSurfaceProps extends UseLiquidTiltOptions {
  className?: string;
  children: ReactNode;
}

export function LiquidTiltSurface({
  className = '',
  children,
  ...tiltOptions
}: LiquidTiltSurfaceProps) {
  const { ref, handlers } = useLiquidTilt<HTMLDivElement>(tiltOptions);

  return (
    <div ref={ref} {...handlers} className={className}>
      {children}
    </div>
  );
}
