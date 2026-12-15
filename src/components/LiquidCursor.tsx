import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { gsap } from '../lib/gsapSetup';
import { usePreloader } from '../context/PreloaderContext';
import { usePerformance } from '../context/PerformanceContext';

type CursorMode = 'default' | 'pointer' | 'slider' | 'view' | 'copy' | 'text';

const MAGNETIC_MAX_PX = 5;

const SLIDER_SELECTOR =
  '[role="slider"], input[type="range"], [data-slider], [aria-orientation="horizontal"][aria-valuenow]';

const TEXT_INPUT_SELECTOR =
  'input:not([type="range"]):not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="reset"]), textarea, select, [contenteditable="true"], [contenteditable=""]';

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], [role="tab"], [role="switch"], [role="radio"], [role="menuitem"], [role="option"]';

function detectDesktopMouseCapable(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    window.matchMedia('(prefers-reduced-motion: no-preference)').matches
  );
}

function resolveCursorSurface(target: EventTarget | null): 'dark' | 'light' {
  const el = target instanceof Element ? target : null;
  return el?.closest('[data-cursor-surface="light"]') ? 'light' : 'dark';
}

function resolveCursorContext(target: EventTarget | null): {
  mode: CursorMode;
  magneticEl: HTMLElement | null;
} {
  const el = target instanceof Element ? target : null;
  if (!el) return { mode: 'default', magneticEl: null };

  if (el.closest(SLIDER_SELECTOR)) {
    return { mode: 'slider', magneticEl: null };
  }

  if (el.closest(TEXT_INPUT_SELECTOR)) {
    return { mode: 'text', magneticEl: null };
  }

  const customTarget = el.closest<HTMLElement>('[data-cursor]');
  if (customTarget) {
    const kind = customTarget.getAttribute('data-cursor');
    if (kind === 'view') {
      return { mode: 'view', magneticEl: null };
    }
    if (kind === 'copy') {
      return { mode: 'copy', magneticEl: null };
    }
    if (kind === 'pointer') {
      return {
        mode: 'pointer',
        magneticEl: customTarget.closest<HTMLElement>('[data-cursor-magnetic]'),
      };
    }
  }

  const interactive = el.closest<HTMLElement>(INTERACTIVE_SELECTOR);
  if (interactive) {
    return {
      mode: 'pointer',
      magneticEl: interactive.closest<HTMLElement>('[data-cursor-magnetic]'),
    };
  }

  return { mode: 'default', magneticEl: null };
}

export default function LiquidCursor() {
  const { isPreloaderDone } = usePreloader();
  const { tier } = usePerformance();
  const [deviceCapable, setDeviceCapable] = useState(detectDesktopMouseCapable);
  const [portalMounted, setPortalMounted] = useState(false);
  const enabled = deviceCapable && tier !== 'low';

  const rootRef = useRef<HTMLDivElement>(null);
  const dartRef = useRef<HTMLDivElement>(null);
  const dartBrightRimRef = useRef<SVGPathElement>(null);
  const microGlintRef = useRef<HTMLDivElement>(null);
  const sliderReticleRef = useRef<HTMLDivElement>(null);
  const dropletRef = useRef<HTMLDivElement>(null);
  const dropletBodyRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  const isPreloaderDoneRef = useRef(isPreloaderDone);
  const hasPointerRef = useRef(false);
  const isInsideDocRef = useRef(false);
  const modeRef = useRef<CursorMode>('default');
  const surfaceRef = useRef<'dark' | 'light'>('dark');
  const pressedRef = useRef(false);
  const copiedFlashRef = useRef(false);
  const magneticElRef = useRef<HTMLElement | null>(null);
  const lastEventTargetRef = useRef<EventTarget | null>(null);

  useEffect(() => {
    setPortalMounted(true);
  }, []);

  useEffect(() => {
    const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: no-preference)');

    const sync = () => {
      setDeviceCapable(pointerQuery.matches && motionQuery.matches);
    };

    sync();
    pointerQuery.addEventListener('change', sync);
    motionQuery.addEventListener('change', sync);
    return () => {
      pointerQuery.removeEventListener('change', sync);
      motionQuery.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    isPreloaderDoneRef.current = isPreloaderDone;
    const root = rootRef.current;
    if (!root || !enabled) return;

    const shouldShow =
      isPreloaderDone &&
      hasPointerRef.current &&
      isInsideDocRef.current &&
      (pressedRef.current || modeRef.current !== 'text');

    gsap.to(root, {
      opacity: shouldShow ? 1 : 0,
      duration: 0.24,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  }, [isPreloaderDone, enabled, portalMounted]);

  useEffect(() => {
    if (!enabled || !portalMounted) {
      document.body.classList.remove('has-liquid-cursor');
      return;
    }

    const root = rootRef.current;
    const dart = dartRef.current;
    const dartBrightRim = dartBrightRimRef.current;
    const microGlint = microGlintRef.current;
    const sliderReticle = sliderReticleRef.current;
    const droplet = dropletRef.current;
    const dropletBody = dropletBodyRef.current;
    const label = labelRef.current;

    if (
      !root ||
      !dart ||
      !dartBrightRim ||
      !microGlint ||
      !sliderReticle ||
      !droplet ||
      !dropletBody ||
      !label
    ) {
      return;
    }

    document.body.classList.add('has-liquid-cursor');

    type PopoverDiv = HTMLDivElement & {
      showPopover?: () => void;
      hidePopover?: () => void;
    };

    const topRoot = root as PopoverDiv;
    const supportsPopover =
      typeof HTMLElement !== 'undefined' &&
      typeof HTMLElement.prototype.showPopover === 'function' &&
      typeof topRoot.showPopover === 'function';

    let promoting = false;
    let promoRaf: number | null = null;

    const promoteToTopLayer = () => {
      if (!supportsPopover || promoting || !topRoot.isConnected) return;
      promoting = true;
      try {
        if (topRoot.matches(':popover-open')) {
          topRoot.hidePopover?.();
        }
        topRoot.showPopover?.();
        document.body.dataset.cursorPopover = 'true';
      } catch {
        delete document.body.dataset.cursorPopover;
      } finally {
        promoting = false;
      }
    };

    const scheduleTopLayerPromote = () => {
      if (!supportsPopover) return;
      if (promoRaf !== null) window.cancelAnimationFrame(promoRaf);
      queueMicrotask(() => {
        if (document.querySelector('[popover]:popover-open:not([data-custom-cursor]), dialog[open]')) {
          promoteToTopLayer();
        }
      });
      promoRaf = window.requestAnimationFrame(() => {
        promoRaf = null;
        if (document.querySelector('[popover]:popover-open:not([data-custom-cursor]), dialog[open]')) {
          promoteToTopLayer();
        }
      });
    };

    promoteToTopLayer();

    let copiedTimer: number | null = null;
    let lastVisualKey = '';
    let pointerX = 0;
    let pointerY = 0;
    let prevPointerX = 0;
    let prevPointerY = 0;
    let vx = 0;
    let vy = 0;
    let squishAngle = 0;

    const ctx = gsap.context(() => {
      gsap.set(root, { opacity: 0 });
      gsap.set(dart, { transformOrigin: '0px 0px', scale: 1, opacity: 1, rotation: 0 });
      gsap.set(dartBrightRim, { opacity: 0 });
      gsap.set(microGlint, { xPercent: -50, yPercent: -50, opacity: 0, scale: 0.4 });
      gsap.set(sliderReticle, { xPercent: -50, yPercent: -50, opacity: 0, scale: 0.7 });
      gsap.set(droplet, { xPercent: -50, yPercent: -50, width: 76, height: 76, scale: 0.45, opacity: 0 });
      gsap.set(dropletBody, { scaleX: 1, scaleY: 1, rotation: 0 });
      gsap.set(label, { opacity: 0 });

      const dartSetX = gsap.quickSetter(dart, 'x', 'px');
      const dartSetY = gsap.quickSetter(dart, 'y', 'px');
      const dartSetRot = gsap.quickSetter(dart, 'rotation', 'deg');

      const sliderSetX = gsap.quickSetter(sliderReticle, 'x', 'px');
      const sliderSetY = gsap.quickSetter(sliderReticle, 'y', 'px');

      const glintXTo = gsap.quickTo(microGlint, 'x', { duration: 0.14, ease: 'power3.out' });
      const glintYTo = gsap.quickTo(microGlint, 'y', { duration: 0.14, ease: 'power3.out' });

      const dropXTo = gsap.quickTo(droplet, 'x', { duration: 0.24, ease: 'power3.out' });
      const dropYTo = gsap.quickTo(droplet, 'y', { duration: 0.24, ease: 'power3.out' });

      const bodySetRot = gsap.quickSetter(dropletBody, 'rotation', 'deg');
      const bodySetSX = gsap.quickSetter(dropletBody, 'scaleX');
      const bodySetSY = gsap.quickSetter(dropletBody, 'scaleY');

      const syncRootVisibility = (visible: boolean) => {
        gsap.to(root, {
          opacity: visible ? 1 : 0,
          duration: 0.16,
          ease: 'power2.out',
          overwrite: 'auto',
        });
      };

      const applyVisuals = () => {
        const mode = modeRef.current;
        const isDragging = pressedRef.current;
        const isCopied = copiedFlashRef.current;
        const key = `${mode}|${isDragging ? 1 : 0}|${isCopied ? 1 : 0}`;
        if (key === lastVisualKey) return;
        lastVisualKey = key;

        if (isCopied) {
          dropletBody.classList.add('liquid-cursor-droplet--emerald');
          label.textContent = 'COPIED ✓';

          gsap.to(dart, { opacity: 0, scale: 0, duration: 0.14, ease: 'power2.in', overwrite: 'auto' });
          gsap.to(sliderReticle, { opacity: 0, scale: 0.7, duration: 0.12, overwrite: 'auto' });
          gsap.to(microGlint, { opacity: 0, scale: 0.4, duration: 0.14, overwrite: 'auto' });
          gsap.to(droplet, {
            width: 88,
            height: 34,
            opacity: 1,
            scale: isDragging ? 0.9 : 1,
            duration: 0.24,
            ease: 'power3.out',
            overwrite: 'auto',
          });
          gsap.to(label, { opacity: 1, duration: 0.16, ease: 'power2.out', overwrite: 'auto' });
          return;
        }

        dropletBody.classList.remove('liquid-cursor-droplet--emerald');

        if (mode === 'slider') {
          gsap.to(dart, { opacity: 0, scale: 0.4, duration: 0.14, ease: 'power2.out', overwrite: 'auto' });
          gsap.to(microGlint, { opacity: 0, scale: 0.4, duration: 0.12, overwrite: 'auto' });
          gsap.to(droplet, { opacity: 0, scale: 0.45, duration: 0.14, overwrite: 'auto' });
          gsap.to(label, { opacity: 0, duration: 0.1, overwrite: 'auto' });
          gsap.to(sliderReticle, {
            opacity: 1,
            scale: isDragging ? 0.92 : 1,
            duration: 0.18,
            ease: 'power3.out',
            overwrite: 'auto',
          });
          return;
        }

        gsap.to(sliderReticle, { opacity: 0, scale: 0.7, duration: 0.14, overwrite: 'auto' });

        if (mode === 'text' && !isDragging) {
          gsap.to(dart, { opacity: 0, scale: 0.5, duration: 0.14, ease: 'power2.out', overwrite: 'auto' });
          gsap.to(microGlint, { opacity: 0, scale: 0.4, duration: 0.12, overwrite: 'auto' });
          gsap.to(droplet, { opacity: 0, scale: 0.45, duration: 0.14, ease: 'power2.out', overwrite: 'auto' });
          gsap.to(label, { opacity: 0, duration: 0.1, overwrite: 'auto' });
          return;
        }

        if (mode === 'view') {
          label.textContent = 'VIEW ↗';
          gsap.to(dart, { opacity: 0, scale: 0, duration: 0.14, ease: 'power2.in', overwrite: 'auto' });
          gsap.to(microGlint, { opacity: 0, scale: 0.4, duration: 0.12, overwrite: 'auto' });
          gsap.to(droplet, {
            width: 76,
            height: 76,
            opacity: 1,
            scale: isDragging ? 0.9 : 1,
            duration: 0.26,
            ease: 'power3.out',
            overwrite: 'auto',
          });
          gsap.to(label, { opacity: 1, duration: 0.16, ease: 'power2.out', overwrite: 'auto' });
          return;
        }

        if (mode === 'copy') {
          label.textContent = 'COPY';
          gsap.to(dart, { opacity: 0, scale: 0, duration: 0.14, ease: 'power2.in', overwrite: 'auto' });
          gsap.to(microGlint, { opacity: 0, scale: 0.4, duration: 0.12, overwrite: 'auto' });
          gsap.to(droplet, {
            width: 74,
            height: 34,
            opacity: 1,
            scale: isDragging ? 0.9 : 1,
            duration: 0.24,
            ease: 'power3.out',
            overwrite: 'auto',
          });
          gsap.to(label, { opacity: 1, duration: 0.16, ease: 'power2.out', overwrite: 'auto' });
          return;
        }

        if (mode === 'pointer' || isDragging) {
          gsap.to(dart, {
            opacity: 1,
            scale: isDragging ? 0.84 : 0.92,
            duration: 0.18,
            ease: 'power3.out',
            overwrite: 'auto',
          });
          gsap.to(dartBrightRim, {
            opacity: 1,
            duration: 0.16,
            ease: 'power2.out',
            overwrite: 'auto',
          });
          gsap.to(microGlint, {
            opacity: isDragging ? 1 : 0.55,
            scale: isDragging ? 1.1 : 1,
            duration: 0.16,
            ease: 'power2.out',
            overwrite: 'auto',
          });
          gsap.to(droplet, {
            opacity: 0,
            scale: 0.45,
            duration: 0.16,
            ease: 'power2.out',
            overwrite: 'auto',
          });
          gsap.to(label, { opacity: 0, duration: 0.1, overwrite: 'auto' });
          return;
        }

        gsap.to(dart, {
          opacity: 1,
          scale: 1,
          duration: 0.18,
          ease: 'power3.out',
          overwrite: 'auto',
        });
        gsap.to(dartBrightRim, {
          opacity: 0,
          duration: 0.16,
          ease: 'power2.out',
          overwrite: 'auto',
        });
        gsap.to(microGlint, {
          opacity: 0,
          scale: 0.4,
          duration: 0.14,
          ease: 'power2.out',
          overwrite: 'auto',
        });
        gsap.to(droplet, {
          opacity: 0,
          scale: 0.45,
          duration: 0.16,
          ease: 'power2.out',
          overwrite: 'auto',
        });
        gsap.to(label, { opacity: 0, duration: 0.1, overwrite: 'auto' });
      };

      const tickerUpdate = (_time: number, deltaMs: number) => {
        if (!hasPointerRef.current || !isInsideDocRef.current) return;

        const dt = Math.min(deltaMs / 1000, 0.05);
        const dx = pointerX - prevPointerX;
        const dy = pointerY - prevPointerY;
        prevPointerX = pointerX;
        prevPointerY = pointerY;

        const smooth = 1 - Math.exp(-15 * dt);
        vx += (dx - vx) * smooth;
        vy += (dy - vy) * smooth;

        const speed = Math.hypot(vx, vy);

        const bankDeg = Math.max(-14, Math.min(14, vx * 0.45));
        dartSetRot(Math.abs(bankDeg) < 0.05 ? 0 : bankDeg);

        if (modeRef.current === 'view') {
          if (speed > 0.35) {
            squishAngle = (Math.atan2(vy, vx) * 180) / Math.PI;
          }
          const stretch = Math.min(0.12, speed * 0.006);
          bodySetRot(squishAngle);
          bodySetSX(1 + stretch);
          bodySetSY(1 - stretch * 0.72);
        } else if (modeRef.current === 'copy' || copiedFlashRef.current) {
          const sx = Math.min(0.12, Math.abs(vx) * 0.005) - Math.min(0.08, Math.abs(vy) * 0.003);
          const sy = Math.min(0.12, Math.abs(vy) * 0.005) - Math.min(0.08, Math.abs(vx) * 0.003);
          bodySetRot(0);
          bodySetSX(1 + sx);
          bodySetSY(1 + sy);
        } else {
          bodySetRot(0);
          bodySetSX(1);
          bodySetSY(1);
        }
      };

      gsap.ticker.add(tickerUpdate);

      const syncSurfaceFromTarget = (target: EventTarget | null) => {
        const nextSurface = resolveCursorSurface(target);
        if (surfaceRef.current !== nextSurface) {
          surfaceRef.current = nextSurface;
          root.dataset.cursorSurface = nextSurface;
        } else if (!root.dataset.cursorSurface) {
          root.dataset.cursorSurface = nextSurface;
        }
      };

      const updateContextFromTarget = (target: EventTarget | null) => {
        syncSurfaceFromTarget(target);
        if (pressedRef.current) return;
        if (target === lastEventTargetRef.current) return;
        lastEventTargetRef.current = target;
        const { mode, magneticEl } = resolveCursorContext(target);
        magneticElRef.current = magneticEl;
        if (modeRef.current !== mode) {
          modeRef.current = mode;
          applyVisuals();
        }
      };

      const syncPointerCoordinates = (e: PointerEvent) => {
        let targetX = e.clientX;
        let targetY = e.clientY;

        const magneticEl = pressedRef.current ? null : magneticElRef.current;
        if (magneticEl && magneticEl.isConnected) {
          const rect = magneticEl.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;
            targetX += Math.max(
              -MAGNETIC_MAX_PX,
              Math.min(MAGNETIC_MAX_PX, (centerX - e.clientX) * 0.22),
            );
            targetY += Math.max(
              -MAGNETIC_MAX_PX,
              Math.min(MAGNETIC_MAX_PX, (centerY - e.clientY) * 0.22),
            );
          }
        }

        pointerX = targetX;
        pointerY = targetY;
        dartSetX(targetX);
        dartSetY(targetY);
        sliderSetX(targetX);
        sliderSetY(targetY);

        if (!hasPointerRef.current) {
          hasPointerRef.current = true;
          prevPointerX = targetX;
          prevPointerY = targetY;
          glintXTo(targetX + 5, targetX + 5);
          glintYTo(targetY + 5, targetY + 5);
          dropXTo(targetX, targetX);
          dropYTo(targetY, targetY);
          applyVisuals();
          if (isPreloaderDoneRef.current) {
            syncRootVisibility(true);
          }
          return;
        }

        glintXTo(targetX + 5);
        glintYTo(targetY + 5);
        dropXTo(targetX);
        dropYTo(targetY);

        if (isPreloaderDoneRef.current) {
          syncRootVisibility(true);
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        if (e.pointerType === 'touch') return;
        document.body.classList.add('has-liquid-cursor');
        isInsideDocRef.current = true;
        updateContextFromTarget(e.target);
        syncPointerCoordinates(e);
      };

      const onPointerOver = (e: PointerEvent) => {
        if (e.pointerType === 'touch') return;
        document.body.classList.add('has-liquid-cursor');
        isInsideDocRef.current = true;
        updateContextFromTarget(e.target);
      };

      const onPointerDown = (e: PointerEvent) => {
        if (e.pointerType === 'touch') return;
        document.body.classList.add('has-liquid-cursor');
        isInsideDocRef.current = true;
        syncSurfaceFromTarget(e.target);

        const { mode, magneticEl } = resolveCursorContext(e.target);
        modeRef.current = mode;
        magneticElRef.current = magneticEl;
        pressedRef.current = true;

        syncPointerCoordinates(e);
        applyVisuals();
        if (isPreloaderDoneRef.current) {
          syncRootVisibility(true);
        }
      };

      const onPointerUpOrCancel = (e: PointerEvent) => {
        if (e.pointerType === 'touch') return;
        pressedRef.current = false;
        const under = document.elementFromPoint(e.clientX, e.clientY);
        if (under) {
          lastEventTargetRef.current = null;
          updateContextFromTarget(under);
        }
        applyVisuals();
      };

      const onDocMouseLeave = () => {
        if (pressedRef.current) return;
        isInsideDocRef.current = false;
        magneticElRef.current = null;
        lastEventTargetRef.current = null;
        document.body.classList.remove('has-liquid-cursor');
        syncRootVisibility(false);
      };

      const onWindowBlur = () => {
        isInsideDocRef.current = false;
        pressedRef.current = false;
        magneticElRef.current = null;
        lastEventTargetRef.current = null;
        document.body.classList.remove('has-liquid-cursor');
        syncRootVisibility(false);
      };

      const onEmailCopied = () => {
        if (copiedTimer !== null) {
          window.clearTimeout(copiedTimer);
        }
        copiedFlashRef.current = true;
        applyVisuals();

        copiedTimer = window.setTimeout(() => {
          copiedFlashRef.current = false;
          applyVisuals();
          copiedTimer = null;
        }, 1200);
      };

      const onToggle = (e: Event) => {
        if (e.target === topRoot || promoting) return;
        const newState = (e as Event & { newState?: string }).newState;
        if (newState === 'open' || (e.target instanceof Element && e.target.matches(':popover-open'))) {
          scheduleTopLayerPromote();
        }
      };

      const onLayerInteractionCheck = () => {
        scheduleTopLayerPromote();
      };

      let scrollSyncRaf: number | null = null;
      const onScrollSync = () => {
        if (!hasPointerRef.current || !isInsideDocRef.current || scrollSyncRaf !== null) return;
        scrollSyncRaf = window.requestAnimationFrame(() => {
          scrollSyncRaf = null;
          const under = document.elementFromPoint(pointerX, pointerY);
          if (under) {
            syncSurfaceFromTarget(under);
          }
        });
      };

      window.addEventListener('pointermove', onPointerMove, { capture: true, passive: true });
      window.addEventListener('pointerover', onPointerOver, { capture: true, passive: true });
      window.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true });
      window.addEventListener('pointerup', onPointerUpOrCancel, { capture: true, passive: true });
      window.addEventListener('pointercancel', onPointerUpOrCancel, { capture: true, passive: true });
      window.addEventListener('scroll', onScrollSync, { capture: true, passive: true });
      window.addEventListener('toggle', onToggle, { capture: true });
      window.addEventListener('pointerdown', onLayerInteractionCheck, { capture: true, passive: true });
      window.addEventListener('click', onLayerInteractionCheck, { capture: true, passive: true });
      window.addEventListener('keydown', onLayerInteractionCheck, { capture: true, passive: true });
      document.documentElement.addEventListener('mouseleave', onDocMouseLeave);
      window.addEventListener('blur', onWindowBlur);
      window.addEventListener('sujal:email-copied', onEmailCopied);

      return () => {
        if (copiedTimer !== null) window.clearTimeout(copiedTimer);
        if (promoRaf !== null) window.cancelAnimationFrame(promoRaf);
        if (scrollSyncRaf !== null) window.cancelAnimationFrame(scrollSyncRaf);
        gsap.ticker.remove(tickerUpdate);
        window.removeEventListener('pointermove', onPointerMove, { capture: true });
        window.removeEventListener('pointerover', onPointerOver, { capture: true });
        window.removeEventListener('pointerdown', onPointerDown, { capture: true });
        window.removeEventListener('pointerup', onPointerUpOrCancel, { capture: true });
        window.removeEventListener('pointercancel', onPointerUpOrCancel, { capture: true });
        window.removeEventListener('scroll', onScrollSync, { capture: true });
        window.removeEventListener('toggle', onToggle, { capture: true });
        window.removeEventListener('pointerdown', onLayerInteractionCheck, { capture: true });
        window.removeEventListener('click', onLayerInteractionCheck, { capture: true });
        window.removeEventListener('keydown', onLayerInteractionCheck, { capture: true });
        document.documentElement.removeEventListener('mouseleave', onDocMouseLeave);
        window.removeEventListener('blur', onWindowBlur);
        window.removeEventListener('sujal:email-copied', onEmailCopied);
        delete document.body.dataset.cursorPopover;
        try {
          if (topRoot.isConnected && topRoot.matches(':popover-open')) {
            topRoot.hidePopover?.();
          }
        } catch {
          // noop
        }
      };
    }, root);

    return () => {
      document.body.classList.remove('has-liquid-cursor');
      hasPointerRef.current = false;
      pressedRef.current = false;
      lastEventTargetRef.current = null;
      magneticElRef.current = null;
      ctx.revert();
    };
  }, [enabled, portalMounted]);

  if (!enabled || !portalMounted) return null;

  return createPortal(
    <div
      ref={rootRef}
      popover="manual"
      data-custom-cursor="true"
      data-glass-skip=""
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        margin: 0,
        padding: 0,
        border: 0,
        background: 'transparent',
        overflow: 'visible',
        pointerEvents: 'none',
        zIndex: 2147483647,
        mixBlendMode: 'normal',
        opacity: 0,
      }}
    >
      <div
        ref={microGlintRef}
        className="liquid-cursor-glint fixed top-0 left-0 w-[7px] h-[7px] rounded-full opacity-0 will-change-transform"
        style={{
          background:
            'radial-gradient(circle, #FFFFFF 0%, rgba(153, 246, 228, 0.85) 48%, rgba(20, 184, 166, 0) 100%)',
        }}
      />

      <div
        ref={sliderReticleRef}
        className="fixed top-0 left-0 flex items-center gap-1.5 opacity-0 will-change-transform"
        style={{ background: 'transparent', mixBlendMode: 'normal' }}
      >
        <svg viewBox="0 0 8 12" width="7" height="11" fill="none" aria-hidden="true" style={{ background: 'transparent', mixBlendMode: 'normal' }}>
          <path
            d="M6.5 1.5L2 6L6.5 10.5"
            stroke="#99F6E4"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span
          className="block w-[6px] h-[6px] rounded-full bg-white"
          style={{
            boxShadow: '0 0 10px rgba(20, 184, 166, 0.95), 0 0 4px rgba(255, 255, 255, 0.95)',
          }}
        />
        <svg viewBox="0 0 8 12" width="7" height="11" fill="none" aria-hidden="true" style={{ background: 'transparent', mixBlendMode: 'normal' }}>
          <path
            d="M1.5 1.5L6 6L1.5 10.5"
            stroke="#99F6E4"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div
        ref={dropletRef}
        className="fixed top-0 left-0 flex items-center justify-center opacity-0 will-change-transform"
      >
        <div
          ref={dropletBodyRef}
          className="liquid-cursor-droplet absolute inset-0 rounded-full will-change-transform"
        />
        <span
          ref={labelRef}
          className="relative z-10 font-mono text-[10px] tracking-[0.16em] font-medium text-white uppercase whitespace-nowrap leading-none select-none opacity-0"
          style={{ textShadow: '0 1px 4px rgba(0, 0, 0, 0.8)' }}
        />
      </div>

      <div
        ref={dartRef}
        className="liquid-cursor-dart-wrap fixed top-0 left-0 w-[28px] h-[28px] will-change-transform"
        style={{
          filter: 'drop-shadow(0 6px 14px rgba(0, 0, 0, 0.65))',
          background: 'transparent',
          mixBlendMode: 'normal',
        }}
      >
        <div className="liquid-cursor-dart-glass absolute inset-0" />
        <svg
          viewBox="0 0 28 28"
          className="relative z-10 w-full h-full overflow-visible"
          style={{ background: 'transparent', mixBlendMode: 'normal' }}
        >
          <defs>
            <linearGradient id="crystalDartRim" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="46%" stopColor="rgba(255, 255, 255, 0.28)" />
              <stop offset="82%" stopColor="#99F6E4" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#E2E8F0" stopOpacity="0.9" />
            </linearGradient>
            <linearGradient id="crystalDartFacet" x1="0%" y1="0%" x2="80%" y2="65%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
              <stop offset="65%" stopColor="#FFFFFF" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M 0.56 0.56 L 24.08 11.76 L 12.6 14.56 Z"
            fill="url(#crystalDartFacet)"
            className="liquid-cursor-dart-facet"
            style={{ mixBlendMode: 'plus-lighter' }}
            opacity="0.75"
          />
          <path
            d="M 0.56 0.56 L 24.08 11.76 L 12.6 14.56 L 8.68 25.2 Z"
            fill="none"
            stroke="url(#crystalDartRim)"
            className="liquid-cursor-dart-rim"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <path
            ref={dartBrightRimRef}
            d="M 0.56 0.56 L 24.08 11.76 L 12.6 14.56 L 8.68 25.2 Z"
            fill="none"
            stroke="rgba(255, 255, 255, 0.94)"
            className="liquid-cursor-dart-bright-rim"
            strokeWidth="1.35"
            strokeLinejoin="round"
            opacity="0"
          />
          <path
            d="M 1.1 1.1 L 12.45 14.3"
            fill="none"
            stroke="rgba(255, 255, 255, 0.78)"
            className="liquid-cursor-dart-spine"
            strokeWidth="1.05"
            strokeLinecap="round"
            style={{ mixBlendMode: 'plus-lighter' }}
          />
        </svg>
      </div>
    </div>,
    document.body,
  );
}
