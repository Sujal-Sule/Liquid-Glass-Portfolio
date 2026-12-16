import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import type gsap from 'gsap';
import { ArrowUpRight, Github, Globe, Trophy } from 'lucide-react';
import LiquidGlass from '../components/LiquidGlass';
import EditorialHeading from '../components/EditorialHeading';
import TelemetryScramble from '../components/TelemetryScramble';
import { useCaseStudy } from '../context/CaseStudyContext';
import { usePerformance } from '../context/PerformanceContext';
import { loadGsap } from '../lib/gsap';
import { loadGsapSetup, useDeferredGsap } from '../hooks/useDeferredGsap';
import { usePostPaintReady } from '../hooks/usePostPaintReady';
import { subscribeForceMount } from '../lib/sectionPrewarm';
import proj1Img from '../assets/images/skillswap.webp';
import proj2Img from '../assets/images/safepulse.webp';
import proj3Img from '../assets/images/echobook.webp';
import origynImg from '../assets/images/origyn.webp';
import aarogyaImg from '../assets/images/aarogya-ai.webp';

interface HackathonEntry {
  index: string;
  event: string;
  organizer: string;
  year: string;
  award?: string;
  project: string;
  slug?: string;
  summary: string;
  liveUrl?: string;
  github?: string;
  image: string;
}

const hackathons: HackathonEntry[] = [
  {
    index: '01',
    event: 'Glitch the Grid',
    organizer: 'GDG IIPS DAVV',
    year: '2026',
    award: '2nd Runner Up',
    project: 'SkillSwap',
    slug: 'skillswap',
    summary:
      'Solo Full-Stack Developer — Built the real-time workspace sync and Gemini AI matching platform end-to-end.',
    liveUrl: 'https://skillswap.sujalsule.in/',
    github: 'https://github.com/Sujal-Sule/SkillSwap-Minor-Project',
    image: proj1Img,
  },
  {
    index: '02',
    event: 'Project Morpheus',
    organizer: 'SIT Lonavala',
    year: '2026',
    award: 'Finalist',
    project: 'SafePulse',
    slug: 'safepulse',
    summary:
      'Full-Stack Developer — Engineered live Mapbox crowd-containment dashboards and animated threat gauges.',
    liveUrl: 'https://safepulse.teamcodezilla.in/',
    github: 'https://github.com/Sujal-Sule/SafePulse',
    image: proj2Img,
  },
  {
    index: '03',
    event: 'BGI Hackathon',
    organizer: 'Blockchain Supply Chain Challenge',
    year: '2026',
    project: 'Origyn',
    slug: 'origyn',
    summary:
      'Solo Web3 Developer — Shipped dual-client (React + Expo) provenance tracking with FastAPI IoT telemetry.',
    github: 'https://github.com/Sujal-Sule/Origyn',
    image: origynImg,
  },
  {
    index: '04',
    event: 'Gemini Live Agent Challenge',
    organizer: 'Google Cloud',
    year: '2026',
    project: 'EchoBook',
    slug: 'echobook',
    summary:
      'AI & Frontend Lead — Built low-latency multimodal voice/text state management over WebSockets.',
    liveUrl: 'https://echobook.sujalsule.in/',
    github: 'https://github.com/Sujal-Sule/EchoBook',
    image: proj3Img,
  },
  {
    index: '05',
    event: 'Odoo Hackathon 2025',
    organizer: 'Gandhinagar, Gujarat',
    year: '2025',
    award: 'Top 200 Nationwide',
    project: 'SkillSwap (v1.0)',
    summary:
      'Full-Stack Developer — Shipped the initial SkillSwap prototype in a 6-hour sprint, qualifying for offline finals.',
    github: 'https://github.com/Rishiraj-1/Skill-Swap-Platform',
    image: proj1Img,
  },
  {
    index: '06',
    event: 'HACKATRON',
    organizer: "IIITM Gwalior (Infotsav '25)",
    year: '2025',
    project: 'AAROGYA AI',
    slug: 'aarogya-ai',
    summary:
      'Solo Full-Stack & AI Developer — Integrated TensorFlow yoga pose correction, medical RAG, and fall detection.',
    github: 'https://github.com/Sujal-Sule/Team_CodeZilla_AAROGYA.AI',
    image: aarogyaImg,
  },
];

export default function HackathonsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const lastXRef = useRef<number>(0);
  const quickXRef = useRef<gsap.QuickToFunc | null>(null);
  const quickYRef = useRef<gsap.QuickToFunc | null>(null);
  const quickRotRef = useRef<gsap.QuickToFunc | null>(null);

  const { openCaseStudy } = useCaseStudy();
  const { tier } = usePerformance();
  const postPaintReady = usePostPaintReady(360);

  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [canShowPreview, setCanShowPreview] = useState(false);

  useEffect(() => {
    const hoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setCanShowPreview(hoverQuery.matches && !motionQuery.matches && tier !== 'low');
    };
    sync();
    hoverQuery.addEventListener('change', sync);
    motionQuery.addEventListener('change', sync);
    return () => {
      hoverQuery.removeEventListener('change', sync);
      motionQuery.removeEventListener('change', sync);
    };
  }, [tier]);

  useEffect(() => {
    const el = previewRef.current;
    if (!canShowPreview || !postPaintReady || !el) {
      quickXRef.current = null;
      quickYRef.current = null;
      quickRotRef.current = null;
      return;
    }

    let cancelled = false;
    void loadGsap().then(({ gsap: gsapLib }) => {
      const target = previewRef.current;
      if (cancelled || !target) return;
      quickXRef.current = gsapLib.quickTo(target, 'x', { duration: 0.28, ease: 'power3.out' });
      quickYRef.current = gsapLib.quickTo(target, 'y', { duration: 0.28, ease: 'power3.out' });
      quickRotRef.current = gsapLib.quickTo(target, 'rotation', {
        duration: 0.35,
        ease: 'power3.out',
      });
    });

    return () => {
      cancelled = true;
      quickXRef.current = null;
      quickYRef.current = null;
      quickRotRef.current = null;
    };
  }, [canShowPreview, postPaintReady]);

  useEffect(() => {
    const prewarmHackathons = () => {
      hackathons.forEach((item) => {
        const img = new Image();
        img.src = item.image;
      });
      const section = sectionRef.current;
      if (!section) return;
      const dividers = section.querySelectorAll('[data-ledger-divider]');
      const rows = section.querySelectorAll('[data-ledger-row-inner]');
      dividers.forEach((el) => {
        (el as HTMLElement).style.transform = 'scaleX(1)';
      });
      rows.forEach((el) => {
        const htmlEl = el as HTMLElement;
        htmlEl.style.opacity = '1';
        htmlEl.style.visibility = 'visible';
        htmlEl.style.transform = 'none';
      });
      void loadGsapSetup().then(({ gsap }) => {
        gsap.set(dividers, { scaleX: 1 });
        gsap.set(rows, { autoAlpha: 1, y: 0 });
      });
    };

    const unsubscribe = subscribeForceMount('hackathons', prewarmHackathons);
    return unsubscribe;
  }, []);

  useDeferredGsap(
    postPaintReady,
    ({ gsap }) => {
      const section = sectionRef.current;
      if (!section) return;

      const dividers = gsap.utils.toArray<HTMLElement>('[data-ledger-divider]', section);
      const rows = gsap.utils.toArray<HTMLElement>('[data-ledger-row-inner]', section);
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          dividers,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.65,
            stagger: 0.07,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 80%',
              once: true,
            },
          },
        );

        gsap.fromTo(
          rows,
          { autoAlpha: 0, y: 14 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.55,
            stagger: 0.06,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 80%',
              once: true,
            },
          },
        );
      });

      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set(dividers, { scaleX: 1, clearProps: 'transform' });
        gsap.set(rows, { autoAlpha: 1, y: 0, clearProps: 'all' });
      });

      return () => mm.revert();
    },
    sectionRef,
    [postPaintReady],
  );

  const handleRowPointerMove = (clientX: number, clientY: number) => {
    if (!canShowPreview) return;

    const previewWidth = 260;
    const previewHeight = 164;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const targetX =
      clientX > vw * 0.56
        ? Math.max(20, clientX - previewWidth - 28)
        : Math.min(vw - previewWidth - 20, clientX + 26);
    const targetY = Math.max(24, Math.min(vh - previewHeight - 24, clientY - previewHeight * 0.5));

    const deltaX = clientX - lastXRef.current;
    lastXRef.current = clientX;
    const tilt = Math.max(-5, Math.min(5, deltaX * 0.22));

    if (!quickXRef.current || !quickYRef.current || !quickRotRef.current) {
      if (previewRef.current) {
        previewRef.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) rotate(${hoveredKey ? tilt : 0}deg)`;
      }
      return;
    }

    if (!hoveredKey) {
      quickXRef.current(targetX, targetX);
      quickYRef.current(targetY, targetY);
      quickRotRef.current(0, 0);
      return;
    }

    quickXRef.current(targetX);
    quickYRef.current(targetY);
    quickRotRef.current(tilt);
  };

  useEffect(() => {
    if (!hoveredKey) return;
    const clear = () => setHoveredKey(null);
    window.addEventListener('scroll', clear, { passive: true });
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('scroll', clear);
      window.removeEventListener('blur', clear);
    };
  }, [hoveredKey]);

  const activeItem = hackathons.find(
    (item) => `${item.event}-${item.year}` === hoveredKey,
  );

  return (
    <section
      id="hackathons"
      ref={sectionRef}
      aria-label="Hackathon Experience and Competitive Achievements"
      className="relative pt-16 sm:pt-20 pb-20 sm:pb-24 px-6 sm:px-8 md:px-12 xl:px-16 overflow-x-clip"
    >
      <div className="relative z-10 w-full max-w-7xl mx-auto">
        <div
          data-nav-anchor=""
          className="mb-10 sm:mb-12 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4"
        >
          <div>
            <div className="mb-4 sm:mb-6">
              <TelemetryScramble
                text="// COMPETITIVE BUILD EXPERIENCE"
                className="section-eyebrow inline-block"
              />
            </div>
            <EditorialHeading
              as="h2"
              className="font-heading italic text-white text-4xl sm:text-5xl md:text-6xl font-display-section"
            >
              Hackathons &amp; Prototyping
            </EditorialHeading>
          </div>
          <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-zinc-400 tabular-nums sm:pb-1">
            06 SPRINTS · NATIONAL FINALS &amp; PODIUMS
          </p>
        </div>

        <ol
          role="list"
          onMouseLeave={() => setHoveredKey(null)}
          className="relative"
        >
          <div
            data-ledger-divider
            aria-hidden="true"
            className="h-px w-full bg-white/[0.1] origin-left will-change-transform"
          />
          {hackathons.map((item) => {
            const key = `${item.event}-${item.year}`;
            const isHovered = hoveredKey === key;
            const isDimmed = hoveredKey !== null && !isHovered;

            return (
              <li
                key={key}
                onMouseEnter={(e) => {
                  lastXRef.current = e.clientX;
                  setHoveredKey(key);
                  handleRowPointerMove(e.clientX, e.clientY);
                }}
                onMouseMove={(e) => handleRowPointerMove(e.clientX, e.clientY)}
                onFocus={() => setHoveredKey(key)}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    setHoveredKey(null);
                  }
                }}
                style={{ opacity: isDimmed ? 0.45 : 1 }}
                className="relative group/ledger transition-opacity duration-300"
              >
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 bg-gradient-to-r from-white/[0.035] via-white/[0.015] to-transparent transition-opacity duration-300 ${
                    isHovered ? 'opacity-100' : 'opacity-0'
                  }`}
                />

                <div
                  data-ledger-row-inner
                  className="relative py-5 sm:py-6 px-1 sm:px-3 grid grid-cols-1 lg:grid-cols-[88px_1.35fr_1.4fr_auto] items-start lg:items-center gap-3.5 lg:gap-6 will-change-transform"
                >
                  <div className="flex lg:flex-col items-baseline lg:items-start gap-2.5 lg:gap-0.5">
                    <span className="text-xs font-mono tabular-nums text-white/50">
                      {item.year}
                    </span>
                    <span className="text-[10px] font-mono tabular-nums tracking-[0.18em] text-white/60">
                      {item.index}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <h3 className="font-heading italic text-2xl sm:text-[26px] text-white leading-none heading-balance transition-transform duration-300 lg:group-hover/ledger:translate-x-2">
                        {item.event}
                      </h3>
                      {item.award && (
                        <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-mono tabular-nums tracking-wide bg-white/[0.08] text-white px-2.5 py-0.5 rounded-full border border-white/[0.14]">
                          <Trophy className="w-3 h-3 text-amber-300" />
                          {item.award}
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs font-body text-white/60">
                      {item.organizer}
                    </p>
                  </div>

                  <p className="text-xs sm:text-sm text-white/65 font-body font-light leading-relaxed max-w-[54ch] prose-pretty">
                    <span className="text-white/95 font-medium">{item.project}:</span>{' '}
                    {item.summary}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 lg:justify-end flex-shrink-0 pt-1 lg:pt-0">
                    {item.slug && (
                      <Link
                        to={`/projects/${item.slug}`}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                            return;
                          }
                          if (item.slug && openCaseStudy(item.slug, { triggerEl: e.currentTarget })) {
                            e.preventDefault();
                          }
                        }}
                      >
                        <LiquidGlass
                          refraction="none"
                          shape="pill"
                          className="rounded-full px-3.5 py-1.5 text-[11px] font-body text-white/85 hover:text-white hover:bg-white/[0.05] transition-colors inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          Case Study <ArrowUpRight className="w-3 h-3" />
                        </LiquidGlass>
                      </Link>
                    )}
                    {item.liveUrl && (
                      <LiquidGlass
                        as="a"
                        refraction="none"
                        shape="pill"
                        href={item.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-full px-3.5 py-1.5 text-[11px] font-body text-white/75 hover:text-white hover:bg-white/[0.05] transition-colors inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <Globe className="w-3 h-3" /> Live
                      </LiquidGlass>
                    )}
                    {item.github && (
                      <LiquidGlass
                        as="a"
                        refraction="none"
                        shape="pill"
                        href={item.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-full px-3.5 py-1.5 text-[11px] font-body text-white/75 hover:text-white hover:bg-white/[0.05] transition-colors inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <Github className="w-3 h-3" /> Repo
                      </LiquidGlass>
                    )}
                  </div>
                </div>

                <div
                  data-ledger-divider
                  aria-hidden="true"
                  className="h-px w-full bg-white/[0.08] origin-left will-change-transform"
                />
              </li>
            );
          })}
        </ol>
      </div>

      {canShowPreview &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={previewRef}
            aria-hidden="true"
            className={`pointer-events-none fixed top-0 left-0 z-[60] w-[260px] h-[164px] rounded-[18px] overflow-hidden border border-white/[0.2] bg-[#050507]/90 shadow-[0_24px_60px_rgba(0,0,0,0.75)] transition-opacity duration-200 will-change-transform ${
              activeItem ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {activeItem && (
              <>
                <img
                  src={activeItem.image}
                  alt=""
                  width={1600}
                  height={800}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, transparent 35%, rgba(5,5,7,0.88) 100%)',
                  }}
                />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-white truncate">
                    {activeItem.project}
                  </span>
                  <span className="text-[10px] font-mono tabular-nums text-white/60">
                    {activeItem.year}
                  </span>
                </div>
              </>
            )}
          </div>,
          document.body,
        )}
    </section>
  );
}
