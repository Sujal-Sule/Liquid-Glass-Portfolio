import { useEffect, useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { gsap, ScrollTrigger, useGSAP, scheduleScrollTriggerRefresh } from '../lib/gsapSetup';
import FadingVideo from '../components/FadingVideo';
import EditorialHeading from '../components/EditorialHeading';
import TelemetryScramble from '../components/TelemetryScramble';
import LiquidGlass from '../components/LiquidGlass';
import { useLiquidTilt } from '../hooks/useLiquidTilt';

const dossierMetrics = [
  { key: 'products', start: 0, target: 6, suffix: '+', label: 'SHIPPED PRODUCTS' },
  { key: 'hackathons', start: 0, target: 5, suffix: '+', label: 'NATIONAL HACKATHONS' },
  { key: 'grad', start: 2020, target: 2027, suffix: '', label: 'B.TECH CSE · SDBC' },
];

const dossierSocials = [
  { name: 'GitHub', href: 'https://github.com/Sujal-Sule' },
  { name: 'LinkedIn', href: 'https://www.linkedin.com/in/sujal-sule/' },
  { name: 'X / Twitter', href: 'https://x.com/SujalSule_31' },
];

export default function AboutSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const { ref: tiltStageRef, handlers: tiltHandlers } = useLiquidTilt<HTMLDivElement>({
    maxTilt: 4,
  });

  useEffect(() => {
    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) {
          ScrollTrigger.refresh();
        }
      });
    } else {
      ScrollTrigger.refresh();
    }
    return () => {
      cancelled = true;
    };
  }, []);

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section) return;

      const clipEl = section.querySelector<HTMLElement>('[data-about-clip]');
      const mediaEl = section.querySelector<HTMLElement>('[data-about-media]');
      const staggerItems = gsap.utils.toArray<HTMLElement>('[data-about-stagger]', section);
      const hairlines = gsap.utils.toArray<HTMLElement>('[data-about-hairline]', section);
      const metricEls = gsap.utils.toArray<HTMLElement>('[data-metric-value]', section);

      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (clipEl) {
          gsap.fromTo(
            clipEl,
            { clipPath: 'inset(10% 0% 10% 0% round 28px)' },
            {
              clipPath: 'inset(0% 0% 0% 0% round 28px)',
              duration: 0.9,
              ease: 'power3.out',
              clearProps: 'clipPath',
              scrollTrigger: {
                trigger: clipEl,
                start: 'top 84%',
                once: true,
              },
            },
          );
        }

        if (clipEl && mediaEl) {
          gsap.fromTo(
            mediaEl,
            { scale: 1.14, yPercent: -6, force3D: true },
            {
              scale: 1.0,
              yPercent: 6,
              ease: 'none',
              force3D: true,
              scrollTrigger: {
                trigger: clipEl,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
                invalidateOnRefresh: true,
              },
            },
          );
        }

        if (staggerItems.length > 0) {
          gsap.fromTo(
            staggerItems,
            { y: 22, opacity: 0, force3D: true },
            {
              y: 0,
              opacity: 1,
              duration: 0.75,
              stagger: 0.08,
              ease: 'power3.out',
              force3D: true,
              clearProps: 'transform',
              scrollTrigger: {
                trigger: section,
                start: 'top 78%',
                once: true,
              },
            },
          );
        }

        if (hairlines.length > 0) {
          gsap.fromTo(
            hairlines,
            { scaleX: 0 },
            {
              scaleX: 1,
              duration: 0.85,
              stagger: 0.1,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: hairlines[0],
                start: 'top 86%',
                once: true,
              },
            },
          );
        }

        metricEls.forEach((el) => {
          const metric = dossierMetrics.find((m) => m.key === el.dataset.metricKey);
          if (!metric) return;
          const proxy = { value: metric.start };
          gsap.to(proxy, {
            value: metric.target,
            duration: 1.15,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 88%',
              once: true,
            },
            onUpdate: () => {
              el.textContent = `${Math.round(proxy.value)}${metric.suffix}`;
            },
            onComplete: () => {
              el.textContent = `${metric.target}${metric.suffix}`;
            },
          });
        });

        scheduleScrollTriggerRefresh();
      });

      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set(
          [clipEl, mediaEl, ...staggerItems, ...hairlines].filter(Boolean) as HTMLElement[],
          { clearProps: 'all', opacity: 1, scaleX: 1 },
        );
        metricEls.forEach((el) => {
          const metric = dossierMetrics.find((m) => m.key === el.dataset.metricKey);
          if (metric) el.textContent = `${metric.target}${metric.suffix}`;
        });
      });

      return () => mm.revert();
    },
    { scope: sectionRef },
  );

  return (
    <section
      id="about"
      ref={sectionRef}
      aria-label="About Sujal Sule"
      className="relative overflow-x-clip w-full"
    >
      <div className="relative z-10 w-full max-w-[1360px] mx-auto px-6 md:px-10 py-28">
        <div className="grid grid-cols-1 lg:grid-cols-[5fr_7fr] gap-12 lg:gap-16 items-center">
          <div
            ref={tiltStageRef}
            data-about-clip
            {...tiltHandlers}
            className="relative aspect-[4/5] w-full max-w-[440px] lg:max-w-none mx-auto rounded-[28px] overflow-hidden bg-[#050507] will-change-transform"
          >
            <div data-about-media className="absolute -inset-[2%] will-change-transform">
              <FadingVideo
                src={import.meta.env.VITE_ABOUT_VIDEO_URL}
                className="w-full h-full object-cover opacity-85"
                style={{ filter: 'grayscale(32%) contrast(1.08)' }}
                maxOpacity={0.92}
              />
            </div>

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[1]"
              style={{
                background:
                  'radial-gradient(ellipse 85% 85% at 50% 45%, transparent 40%, rgba(5, 5, 7, 0.8) 100%), linear-gradient(to top, rgba(5, 5, 7, 0.78) 0%, transparent 38%)',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[2] rounded-[28px] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),inset_0_0_0_1px_rgba(255,255,255,0.08)]"
            />

            <div className="absolute top-4 left-4 z-[3]">
              <LiquidGlass
                variant="strong"
                shape="pill"
                className="rounded-full px-3 py-1.5 inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.16em] text-white/90 tabular-nums"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                <span>INDORE, IN · 22.7196° N</span>
              </LiquidGlass>
            </div>

            <div className="absolute bottom-4 inset-x-4 z-[3]">
              <LiquidGlass
                variant="strong"
                shape="rounded"
                className="rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3 text-[11px] font-mono tracking-[0.06em]"
              >
                <span className="text-white/95 font-medium truncate">
                  VP · Software Incubation Center
                </span>
                <span className="text-white/60 tabular-nums flex-shrink-0">
                  SDBC &apos;27
                </span>
              </LiquidGlass>
            </div>
          </div>

          <div className="min-w-0">
            <div data-about-stagger className="mb-5 will-change-transform">
              <TelemetryScramble
                text="// ABOUT ME"
                className="section-eyebrow inline-block"
              />
            </div>

            <EditorialHeading
              as="h2"
              className="font-serif italic text-white text-[clamp(2.35rem,4vw,3.75rem)] leading-[1.02] tracking-[-0.025em] font-display-section"
            >
              Full-Stack AI &amp; Product Engineer building real-time web systems with MERN, TypeScript, and Python/FastAPI.
            </EditorialHeading>

            <p
              data-about-stagger
              className="mt-6 text-[16px] md:text-[17px] leading-relaxed text-white/72 max-w-[60ch] font-body font-light prose-pretty will-change-transform"
            >
              Final-year CSE student and Vice President of the Software Incubation Center, shipping fast interfaces backed by clean distributed APIs and multimodal AI architectures across production products and national hackathon sprints.
            </p>

            <div
              data-about-stagger
              className="my-8 py-6 relative grid grid-cols-3 gap-4 sm:gap-6 will-change-transform"
            >
              <div
                data-about-hairline
                aria-hidden="true"
                className="absolute top-0 inset-x-0 h-px bg-white/[0.08] origin-left will-change-transform"
              />
              {dossierMetrics.map((metric) => (
                <div key={metric.key} className="min-w-0">
                  <div
                    data-metric-value
                    data-metric-key={metric.key}
                    className="font-serif italic text-3xl sm:text-4xl md:text-[2.6rem] text-white leading-none tabular-nums"
                  >
                    {metric.target}
                    {metric.suffix}
                  </div>
                  <p className="mt-2 text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.16em] text-zinc-400 leading-snug">
                    {metric.label}
                  </p>
                </div>
              ))}
              <div
                data-about-hairline
                aria-hidden="true"
                className="absolute bottom-0 inset-x-0 h-px bg-white/[0.08] origin-left will-change-transform"
              />
            </div>

            <div
              data-about-stagger
              className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 will-change-transform"
            >
              <div>
                <span className="text-[10.5px] font-mono uppercase tracking-[0.18em] text-[#A1A1AA] block mb-1.5">
                  EDUCATION
                </span>
                <p className="text-sm sm:text-base text-white/95 font-body font-medium prose-pretty">
                  B.Tech in Computer Science &amp; Engineering
                </p>
                <p className="text-xs sm:text-sm text-[#A1A1AA] font-body font-light tabular-nums mt-0.5">
                  SDBC, Indore · 2023 – 2027
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {dossierSocials.map((social) => (
                  <LiquidGlass
                    as="a"
                    key={social.name}
                    variant="strong"
                    shape="pill"
                    data-cursor="pointer"
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full px-4 py-2 text-xs font-body font-medium text-white/90 hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    <span>{social.name}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </LiquidGlass>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
