import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { gsap } from '../lib/gsapSetup';
import { usePreloader } from '../context/PreloaderContext';

const RING_RADIUS = 88;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function createCircularLensMapUrl(): string {
  if (typeof document === 'undefined') return '';

  const size = 156;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;
  const half = size / 2;

  for (let y = 0; y < size; y++) {
    const dy = (y + 0.5 - half) / half;
    for (let x = 0; x < size; x++) {
      const dx = (x + 0.5 - half) / half;
      const dist = Math.hypot(dx, dy);

      let red = 128;
      let green = 128;

      if (dist > 0.0001 && dist <= 1) {
        const nx = dx / dist;
        const ny = dy / dist;

        let strength: number;
        if (dist < 0.62) {
          strength = (dist / 0.62) * 0.12;
        } else {
          const t = Math.max(0, Math.min(1, (dist - 0.62) / 0.38));
          const smooth = t * t * (3 - 2 * t);
          strength = 0.12 + smooth * 0.88;
        }

        red = Math.round(128 - nx * strength * 127);
        green = Math.round(128 - ny * strength * 127);
      }

      const idx = (y * size + x) * 4;
      data[idx] = Math.max(0, Math.min(255, red));
      data[idx + 1] = Math.max(0, Math.min(255, green));
      data[idx + 2] = 128;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/png');
}

export default function LiquidPreloader() {
  const {
    targetProgressRef,
    milestoneLabelRef,
    triggerRevealHandoff,
    finishCurtain,
  } = usePreloader();

  const lensMapUrl = useMemo(() => createCircularLensMapUrl(), []);

  const curtainRef = useRef<HTMLDivElement>(null);
  const causticRingRef = useRef<SVGSVGElement>(null);
  const apertureGridRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const monogramRef = useRef<HTMLSpanElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);
  const telemetryBarRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLSpanElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    document.documentElement.removeAttribute('data-intro-pending');
  }, []);

  useEffect(() => {
    const curtain = curtainRef.current;
    const causticRing = causticRingRef.current;
    const apertureGrid = apertureGridRef.current;
    const lens = lensRef.current;
    const monogram = monogramRef.current;
    const ring = ringRef.current;
    const telemetryBar = telemetryBarRef.current;
    const statusEl = statusRef.current;
    const counterEl = counterRef.current;
    const barEl = barRef.current;

    if (
      !curtain ||
      !causticRing ||
      !apertureGrid ||
      !lens ||
      !monogram ||
      !ring ||
      !telemetryBar ||
      !statusEl ||
      !counterEl ||
      !barEl
    ) {
      return;
    }

    let cancelled = false;
    let rafId: number | null = null;
    let exitStarted = false;
    let reachedHundredAt: number | null = null;
    let displayed = 0;
    let lastDisplayedInt = -1;
    let lastLabel = statusEl.textContent ?? '';
    let lastTime = performance.now();

    const ctx = gsap.context(() => {
      gsap.set(curtain, { yPercent: 0 });
      gsap.set([apertureGrid, telemetryBar], { y: 0, opacity: 1, scale: 1 });

      gsap.to(causticRing, {
        rotation: 360,
        duration: 3.5,
        ease: 'none',
        repeat: -1,
        transformOrigin: '50% 50%',
        force3D: true,
      });

      const launchExit = () => {
        if (cancelled || exitStarted) return;
        exitStarted = true;

        const exitTl = gsap.timeline({
          onComplete: () => {
            if (!cancelled) finishCurtain();
          },
        });

        exitTl
          .to(
            apertureGrid,
            {
              opacity: 0,
              scale: 0.94,
              duration: 0.24,
              ease: 'power2.in',
              force3D: true,
              onComplete: () => {
                lens.style.backdropFilter = 'none';
                lens.style.setProperty('-webkit-backdrop-filter', 'none');
              },
            },
            0,
          )
          .to(
            telemetryBar,
            {
              opacity: 0,
              y: -14,
              duration: 0.24,
              ease: 'power2.in',
              force3D: true,
            },
            0,
          )
          .to(
            curtain,
            {
              yPercent: -100,
              duration: 0.72,
              ease: 'power4.inOut',
              force3D: true,
            },
            0.25,
          )
          .call(
            () => {
              if (!cancelled) triggerRevealHandoff();
            },
            [],
            0.25 + 0.72 * 0.4,
          );
      };

      const tick = (now: number) => {
        if (cancelled || exitStarted) return;

        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        const target = targetProgressRef.current;
        const dampFactor = 1 - Math.exp(-9.5 * dt);
        displayed += (target - displayed) * dampFactor;

        if (target >= 100 && displayed > 99.65) {
          displayed = 100;
        }

        const ratio = Math.min(1, Math.max(0, displayed / 100));
        const dashOffset = (RING_CIRCUMFERENCE * (1 - ratio)).toFixed(2);

        ring.style.strokeDashoffset = dashOffset;
        barEl.style.transform = `scaleX(${ratio.toFixed(4)})`;
        monogram.style.transform = `scale(${(0.96 + 0.04 * ratio).toFixed(4)})`;

        const rounded = Math.min(100, Math.max(0, Math.round(displayed)));
        if (rounded !== lastDisplayedInt) {
          lastDisplayedInt = rounded;
          counterEl.textContent = `${String(rounded).padStart(2, '0')}%`;
        }

        const label = milestoneLabelRef.current;
        if (label !== lastLabel) {
          lastLabel = label;
          statusEl.textContent = label;
        }

        if (target >= 100 && displayed >= 100) {
          if (reachedHundredAt === null) {
            reachedHundredAt = now;
          }
          if (now - reachedHundredAt >= 160) {
            launchExit();
            return;
          }
        }

        rafId = window.requestAnimationFrame(tick);
      };

      rafId = window.requestAnimationFrame(tick);
    }, curtain);

    return () => {
      cancelled = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      ctx.revert();
    };
  }, [targetProgressRef, milestoneLabelRef, triggerRevealHandoff, finishCurtain]);

  const lensBackdrop = lensMapUrl
    ? 'url(#preloader-lens-refract) blur(0.4px) saturate(210%) brightness(1.22)'
    : 'blur(0.4px) saturate(210%) brightness(1.22)';

  return (
    <div
      ref={curtainRef}
      role="status"
      aria-label="Loading Sujal Sule Portfolio"
      className="fixed inset-0 z-[100] overflow-hidden bg-[#050507] flex items-center justify-center select-none will-change-transform"
    >
      {lensMapUrl && (
        <svg
          aria-hidden="true"
          style={{
            position: 'fixed',
            width: 0,
            height: 0,
            pointerEvents: 'none',
            overflow: 'hidden',
          }}
        >
          <defs>
            <filter
              id="preloader-lens-refract"
              x="0%"
              y="0%"
              width="100%"
              height="100%"
              filterUnits="objectBoundingBox"
              primitiveUnits="objectBoundingBox"
              colorInterpolationFilters="sRGB"
            >
              <feImage
                href={lensMapUrl}
                x="0"
                y="0"
                width="1"
                height="1"
                preserveAspectRatio="none"
                result="lensMap"
              />
              <feColorMatrix
                in="SourceGraphic"
                type="matrix"
                values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
                result="srcR"
              />
              <feColorMatrix
                in="SourceGraphic"
                type="matrix"
                values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
                result="srcG"
              />
              <feColorMatrix
                in="SourceGraphic"
                type="matrix"
                values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
                result="srcB"
              />
              <feDisplacementMap
                in="srcR"
                in2="lensMap"
                scale="0.1891"
                xChannelSelector="R"
                yChannelSelector="G"
                result="dispR"
              />
              <feDisplacementMap
                in="srcG"
                in2="lensMap"
                scale="0.1795"
                xChannelSelector="R"
                yChannelSelector="G"
                result="dispG"
              />
              <feDisplacementMap
                in="srcB"
                in2="lensMap"
                scale="0.1699"
                xChannelSelector="R"
                yChannelSelector="G"
                result="dispB"
              />
              <feBlend in="dispR" in2="dispG" mode="screen" result="rg" />
              <feBlend in="rg" in2="dispB" mode="screen" result="refracted" />
            </filter>
          </defs>
        </svg>
      )}

      <div
        ref={apertureGridRef}
        className="grid place-items-center w-[184px] h-[184px] relative z-10 will-change-transform"
      >
        <svg
          ref={causticRingRef}
          aria-hidden="true"
          viewBox="0 0 168 168"
          className="col-start-1 row-start-1 w-[168px] h-[168px] pointer-events-none z-0 will-change-transform"
        >
          <defs>
            <linearGradient id="causticArcGradA" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#14B8A6" stopOpacity="0" />
              <stop offset="28%" stopColor="#14B8A6" stopOpacity="0.88" />
              <stop offset="56%" stopColor="#F8FAFC" stopOpacity="1" />
              <stop offset="82%" stopColor="#14B8A6" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#14B8A6" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="causticArcGradB" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#14B8A6" stopOpacity="0" />
              <stop offset="30%" stopColor="#14B8A6" stopOpacity="0.78" />
              <stop offset="55%" stopColor="#F8FAFC" stopOpacity="0.98" />
              <stop offset="80%" stopColor="#14B8A6" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#14B8A6" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M 16.03 52.3 A 75 75 0 0 1 143.1 37.83"
            fill="none"
            stroke="#14B8A6"
            strokeOpacity="0.48"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d="M 16.03 52.3 A 75 75 0 0 1 143.1 37.83"
            fill="none"
            stroke="url(#causticArcGradA)"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M 151.97 115.7 A 75 75 0 0 1 24.9 130.17"
            fill="none"
            stroke="#14B8A6"
            strokeOpacity="0.42"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <path
            d="M 151.97 115.7 A 75 75 0 0 1 24.9 130.17"
            fill="none"
            stroke="url(#causticArcGradB)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>

        <div
          ref={lensRef}
          className="col-start-1 row-start-1 relative z-10 w-[156px] h-[156px] rounded-full flex items-center justify-center preloader-optical-lens"
          style={{
            backdropFilter: lensBackdrop,
            WebkitBackdropFilter: lensBackdrop,
            background:
              'radial-gradient(circle at 32% 24%, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.02) 48%, rgba(5, 5, 7, 0.18) 100%)',
            boxShadow:
              'inset 0 2px 6px rgba(255, 255, 255, 0.38), inset 0 -8px 18px rgba(13, 148, 136, 0.16), 0 24px 60px rgba(0, 0, 0, 0.85)',
          }}
        >
          <span
            ref={monogramRef}
            style={{
              transform: 'scale(0.96)',
              textShadow: '0 2px 12px rgba(0, 0, 0, 0.6)',
            }}
            className="relative z-10 font-heading italic text-4xl text-white tracking-[-0.04em] leading-none will-change-transform"
          >
            SS
          </span>
        </div>

        <svg
          aria-hidden="true"
          viewBox="0 0 184 184"
          className="col-start-1 row-start-1 relative z-20 w-[184px] h-[184px] -rotate-90 pointer-events-none"
        >
          <defs>
            <linearGradient id="preloaderRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F8FAFC" stopOpacity="0.96" />
              <stop offset="62%" stopColor="#E2E8F0" stopOpacity="0.78" />
              <stop offset="100%" stopColor="#14B8A6" stopOpacity="0.96" />
            </linearGradient>
          </defs>
          <circle
            cx="92"
            cy="92"
            r={RING_RADIUS}
            fill="none"
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth="1"
          />
          <circle
            ref={ringRef}
            cx="92"
            cy="92"
            r={RING_RADIUS}
            fill="none"
            stroke="url(#preloaderRingGrad)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={RING_CIRCUMFERENCE}
          />
        </svg>
      </div>

      <div
        ref={telemetryBarRef}
        className="absolute inset-x-0 bottom-0 z-20 pointer-events-none will-change-transform"
      >
        <div className="max-w-7xl mx-auto px-6 pb-10 flex items-end justify-between gap-6">
          <span
            ref={statusRef}
            className="font-mono text-[10px] sm:text-xs tracking-[0.22em] uppercase text-white/60"
          >
            SUJAL SULE · LOADING TYPOGRAPHY
          </span>

          <div className="flex items-center gap-4">
            <div className="w-28 sm:w-44 h-px bg-white/10 overflow-hidden">
              <div
                ref={barRef}
                className="h-full w-full origin-left will-change-transform"
                style={{
                  transform: 'scaleX(0)',
                  background:
                    'linear-gradient(90deg, rgba(20, 184, 166, 0.85) 0%, #E2E8F0 70%, #F8FAFC 100%)',
                }}
              />
            </div>
            <span
              ref={counterRef}
              style={{ fontVariantNumeric: 'tabular-nums' }}
              className="font-mono text-sm sm:text-base tracking-[0.14em] text-white/95 min-w-[4.5ch] text-right"
            >
              00%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
