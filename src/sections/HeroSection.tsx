import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight, Download } from 'lucide-react';
import { GlassActionButton } from '@/components/liquid-glass/glass-action-button';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { GlassLayer } from '@/components/liquid-glass/glass-layer';
import EditorialHeading from '../components/EditorialHeading';
import TelemetryScramble from '../components/TelemetryScramble';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import { usePreloader } from '../context/PreloaderContext';
import { usePerformance } from '../context/PerformanceContext';
import {
  BRIGHT_SWEEP_COLORS,
  prepareResumePdfDownload,
  triggerPreparedPdfDownload,
  useResumeDownloadSweep,
  type PreparedResumeDownload,
} from '../hooks/useResumeDownloadSweep';
import { forceMountSection } from '../lib/sectionPrewarm';

const HeroObsidianCanvas = lazy(() => import('../components/HeroObsidianCanvas'));

interface CanvasErrorBoundaryProps {
  children: ReactNode;
  onError: () => void;
}

class CanvasErrorBoundary extends Component<CanvasErrorBoundaryProps, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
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

export default function HeroSection() {
  const heroRef = useRef<HTMLElement>(null);
  const { scrollToSection } = useSmoothScroll();
  const { isPreloaderDone, markHeroReady } = usePreloader();
  const { tier, isEvaluated } = usePerformance();
  const { warmDownloadSweep } = useResumeDownloadSweep();
  const heroResumeDownloadRef = useRef<PreparedResumeDownload | null>(null);
  const [isInView, setIsInView] = useState(true);
  const [webglFailed, setWebglFailed] = useState(false);
  const [canUseCanvas, setCanUseCanvas] = useState(true);
  const [canMountCanvas, setCanMountCanvas] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const shouldRenderHeroCanvas =
    canMountCanvas && isEvaluated && tier !== 'low' && canUseCanvas && !webglFailed;

  useEffect(() => {
    if (!canUseCanvas || webglFailed) return;
    let cancelled = false;
    let timerId: number | null = null;
    const rafId = window.requestAnimationFrame(() => {
      timerId = window.setTimeout(() => {
        if (!cancelled) setCanMountCanvas(true);
      }, 60);
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [canUseCanvas, webglFailed]);

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const hasWebGL = detectWebGLSupport();

    const update = () => {
      setPrefersReducedMotion(motionQuery.matches);
      const enabled = !motionQuery.matches && hasWebGL;
      setCanUseCanvas(enabled);
      if (!enabled) {
        markHeroReady();
      }
    };

    update();
    motionQuery.addEventListener('change', update);
    return () => motionQuery.removeEventListener('change', update);
  }, [markHeroReady]);

  useEffect(() => {
    if (webglFailed || (isEvaluated && tier === 'low')) {
      markHeroReady();
    }
  }, [webglFailed, isEvaluated, tier, markHeroReady]);

  useEffect(() => {
    const el = heroRef.current;
    if (!el || !canUseCanvas || webglFailed) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
      },
      { threshold: 0 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [canUseCanvas, webglFailed]);

  return (
    <section
      id="portfolio"
      ref={heroRef}
      aria-label="Hero — Sujal Sule Full-Stack AI & Product Engineer"
      className="relative lg:sticky lg:top-0 lg:z-[1] min-h-screen w-full overflow-hidden flex flex-col justify-between px-6 md:px-10 pt-28 pb-8 bg-transparent"
    >
      <div
        className={`pointer-events-none absolute inset-0 transition-transform duration-1000 ease-out ${
          prefersReducedMotion || isPreloaderDone ? 'scale-100' : 'scale-[1.05]'
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            background:
              'radial-gradient(ellipse 72% 52% at 50% 42%, rgba(226, 232, 240, 0.08) 0%, rgba(13, 148, 136, 0.11) 36%, rgba(5, 5, 7, 0) 74%)',
          }}
        />
        {shouldRenderHeroCanvas && (
          <CanvasErrorBoundary onError={() => setWebglFailed(true)}>
            <Suspense fallback={null}>
              <HeroObsidianCanvas containerRef={heroRef} isInView={isInView} />
            </Suspense>
          </CanvasErrorBoundary>
        )}

        <div
          aria-hidden="true"
          className="absolute inset-0 z-[1] pointer-events-none"
          style={{
            background: 'linear-gradient(to bottom, transparent 58%, #050507 100%)',
          }}
        />
      </div>

      <div
        data-hero-stage
        className="relative z-10 flex-1 flex flex-col justify-between will-change-transform"
      >
        <div aria-hidden="true" className="hidden md:block h-2" />

        <div className="flex flex-col items-center justify-center my-auto py-4 text-center">
          <div
            className={`mb-7 md:mb-8 transition-[opacity,transform] duration-700 ease-out ${
              isPreloaderDone ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
            }`}
          >
            <div
              data-glass-host=""
              data-glass-tone="dark"
              className="relative rounded-full flex items-center px-1.5 py-1.5 pr-4 text-xs md:text-[13px] border border-white/15 bg-white/10 text-white shadow-sm backdrop-blur-md"
            >
              <GlassLayer material="clear" tint={0.35} swell={false} pull={false} />
              <span className="bg-white text-black px-3 py-1 text-xs md:text-[13px] font-semibold rounded-full mr-3">
                Sujal Sule
              </span>
              <span className="text-xs md:text-[13px] text-white/95 font-light inline-block">
                Full-Stack AI &amp; Product Engineer
              </span>
            </div>
          </div>

          <EditorialHeading
            as="h1"
            trigger="mount"
            startWhen={isPreloaderDone}
            delay={0}
            className="font-serif italic text-white font-display-hero text-[clamp(3.6rem,7.4vw,7rem)] leading-[0.94] tracking-[-0.03em] max-w-[1140px] mx-auto text-center"
          >
            Crafting Scalable AI Systems &amp; Modern Web Experiences
          </EditorialHeading>

          <p
            className={`text-[15px] md:text-[17px] leading-relaxed text-white/78 max-w-[640px] mx-auto mt-6 font-body font-light text-center prose-pretty [text-shadow:0_2px_20px_rgba(5,5,7,0.75)] transition-[opacity,transform] duration-700 ease-out ${
              isPreloaderDone ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
            }`}
          >
            Building real-time full-stack platforms, multimodal AI products, and tactile web interfaces — from architecture to production.
          </p>

          <div
            className={`mt-9 flex flex-wrap items-center justify-center gap-3 transition-[opacity,transform] duration-700 ease-out ${
              isPreloaderDone ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
            }`}
          >
            <GlassButton
              size="lg"
              tint={0.35}
              icon={<ArrowUpRight />}
              data-cursor-magnetic=""
              onMouseEnter={() => forceMountSection('archives')}
              onPointerDown={() => forceMountSection('archives')}
              onFocus={() => forceMountSection('archives')}
              onClick={() => {
                forceMountSection('archives');
                scrollToSection('archives');
              }}
              className="text-white"
            >
              View My Work
            </GlassButton>

            <GlassActionButton
              size="lg"
              material="tinted"
              data-glass-tone="light"
              icon={<Download />}
              pendingLabel="Downloading"
              successLabel="Downloaded"
              resetAfter={2200}
              data-cursor="pointer"
              data-cursor-magnetic=""
              onPointerEnter={(e) => warmDownloadSweep(e.currentTarget, 'center')}
              onAction={async () => {
                heroResumeDownloadRef.current?.revoke();
                heroResumeDownloadRef.current = await prepareResumePdfDownload();
              }}
              onActionError={() => {
                heroResumeDownloadRef.current?.revoke();
                heroResumeDownloadRef.current = null;
              }}
              sweep={{
                from: 'center',
                colors: BRIGHT_SWEEP_COLORS,
                onComplete: () => {
                  const prepared = heroResumeDownloadRef.current;
                  heroResumeDownloadRef.current = null;
                  triggerPreparedPdfDownload(prepared);
                },
              }}
              className="bg-white text-neutral-950 font-semibold"
            >
              Download Résumé (PDF)
            </GlassActionButton>

            <GlassButton
              size="lg"
              tint={0.25}
              icon={<ArrowUpRight />}
              data-cursor-magnetic=""
              onMouseEnter={() => forceMountSection('contact')}
              onPointerDown={() => forceMountSection('contact')}
              onFocus={() => forceMountSection('contact')}
              onClick={() => {
                forceMountSection('contact');
                scrollToSection('contact');
              }}
              className="text-white"
            >
              Let&apos;s Connect
            </GlassButton>
          </div>
        </div>

        <div
          className={`w-full max-w-[1440px] mx-auto pt-4 grid grid-cols-1 md:grid-cols-3 items-end gap-4 text-[11px] font-mono tracking-[0.16em] uppercase text-white/45 tabular-nums transition-[opacity,transform] duration-700 ease-out ${
            isPreloaderDone ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
          }`}
        >
          <div className="hidden md:flex items-center gap-2.5">
            <span className="relative flex w-1.5 h-1.5" aria-hidden="true">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex w-1.5 h-1.5 rounded-full bg-emerald-400" />
            </span>
            <span>AVAILABLE FOR 2026/2027 ROLES · INDORE, IN</span>
          </div>

          <button
            type="button"
            onClick={() => scrollToSection('expertise')}
            className="flex flex-col items-center gap-2.5 mx-auto text-white/55 hover:text-white transition-colors cursor-pointer"
          >
            <span
              aria-hidden="true"
              className={`block w-px h-[22px] origin-top bg-gradient-to-b from-white/15 via-white/80 to-white/15 will-change-transform ${
                prefersReducedMotion || !isPreloaderDone ? '' : 'sujal-scroll-line'
              }`}
            />
            <TelemetryScramble
              text="SCROLL TO EXPLORE"
              trigger="mount"
              startWhen={isPreloaderDone}
              delay={0.5}
              duration={0.75}
              className="inline-block"
            />
          </button>

          <div className="hidden md:block md:text-right">
            <span>6+ SHIPPED PRODUCTS · ODOO NATIONAL FINALIST</span>
          </div>
        </div>
      </div>
    </section>
  );
}
