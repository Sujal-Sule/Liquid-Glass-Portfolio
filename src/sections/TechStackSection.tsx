import { useRef, useState } from 'react';
import { gsap, useGSAP, scheduleScrollTriggerRefresh } from '../lib/gsapSetup';
import { usePostPaintReady } from '../hooks/usePostPaintReady';
import LiquidGlass from '../components/LiquidGlass';
import EditorialHeading from '../components/EditorialHeading';
import TelemetryScramble from '../components/TelemetryScramble';

const stackRows = [
  {
    code: '01',
    category: 'Languages',
    proof: 'TYPE-SAFE SYSTEMS',
    skills: ['TypeScript', 'JavaScript (ES6+)', 'Python', 'SQL', 'C++'],
  },
  {
    code: '02',
    category: 'Frontend',
    proof: 'SSR · WEBGPU · MOTION',
    skills: ['React 19', 'Next.js', 'Vite', 'Tailwind CSS', 'Framer Motion', 'Three.js'],
  },
  {
    code: '03',
    category: 'Backend & Data',
    proof: 'REAL-TIME APIS · DATA',
    skills: [
      'FastAPI',
      'Node.js',
      'Express',
      'WebSockets',
      'MongoDB',
      'PostgreSQL',
      'Firebase',
      'Supabase',
    ],
  },
  {
    code: '04',
    category: 'Cloud & Tools',
    proof: 'EDGE DEPLOY · CI/CD',
    skills: ['Vercel', 'GCP', 'Render', 'Docker', 'Git/GitHub'],
  },
];

const totalTechCount = stackRows.reduce((sum, row) => sum + row.skills.length, 0);

export default function TechStackSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [hoveredRow, setHoveredRow] = useState<string | null>(null);
  const postPaintReady = usePostPaintReady(260);

  useGSAP(
    () => {
      if (!postPaintReady) return;
      const section = sectionRef.current;
      if (!section) return;

      const headingEl = section.querySelector<HTMLElement>('[data-stack-heading]');
      const rows = gsap.utils.toArray<HTMLElement>('[data-stack-row]', section);

      const mm = gsap.matchMedia();

      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        if (headingEl) {
          gsap.fromTo(
            headingEl,
            { y: 24, force3D: true },
            {
              y: -24,
              ease: 'none',
              force3D: true,
              scrollTrigger: {
                trigger: section,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 1,
                invalidateOnRefresh: true,
              },
            },
          );
        }

        rows.forEach((row, index) => {
          const isOddRow = index % 2 === 0;
          gsap.fromTo(
            row,
            { xPercent: isOddRow ? -2.5 : 2.5, force3D: true },
            {
              xPercent: isOddRow ? 2.5 : -2.5,
              ease: 'none',
              force3D: true,
              scrollTrigger: {
                trigger: section,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 1,
                invalidateOnRefresh: true,
              },
            },
          );
        });

        scheduleScrollTriggerRefresh();
      });

      mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
        if (headingEl) gsap.set(headingEl, { clearProps: 'all' });
        gsap.set(rows, { clearProps: 'all' });
      });

      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set(([headingEl, ...rows].filter(Boolean) as HTMLElement[]), {
          clearProps: 'all',
        });
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [postPaintReady] },
  );

  return (
    <section
      id="stack"
      ref={sectionRef}
      aria-label="Technical Stack — Languages, Frontend, Backend, Data, Cloud and Tools"
      className="relative pt-16 sm:pt-20 pb-20 sm:pb-24 px-6 sm:px-8 md:px-12 xl:px-12 overflow-x-clip"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        style={{
          WebkitMaskImage:
            'radial-gradient(ellipse 70% 60% at 50% 50%, black 0%, transparent 100%)',
          maskImage:
            'radial-gradient(ellipse 70% 60% at 50% 50%, black 0%, transparent 100%)',
        }}
      >
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full opacity-[0.2]"
        >
          <defs>
            <linearGradient id="stack-ribbon-silver" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#E2E8F0" stopOpacity="0" />
              <stop offset="28%" stopColor="#0D9488" stopOpacity="0.16" />
              <stop offset="52%" stopColor="#E2E8F0" stopOpacity="0.32" />
              <stop offset="76%" stopColor="#4338CA" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#E2E8F0" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="stack-ribbon-teal" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0D9488" stopOpacity="0" />
              <stop offset="34%" stopColor="#4338CA" stopOpacity="0.14" />
              <stop offset="56%" stopColor="#0D9488" stopOpacity="0.28" />
              <stop offset="82%" stopColor="#E2E8F0" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#E2E8F0" stopOpacity="0" />
            </linearGradient>
            <filter id="stack-beam-tight" x="-5%" y="-20%" width="110%" height="140%">
              <feGaussianBlur stdDeviation="8" />
            </filter>
          </defs>
          <g filter="url(#stack-beam-tight)">
            <path
              d="M -120 620 C 320 420, 920 260, 1560 140"
              fill="none"
              stroke="url(#stack-ribbon-silver)"
              strokeWidth="12"
            />
            <path
              d="M -100 760 C 420 560, 980 420, 1580 290"
              fill="none"
              stroke="url(#stack-ribbon-teal)"
              strokeWidth="10"
            />
          </g>
          <path
            d="M -120 620 C 320 420, 920 260, 1560 140"
            fill="none"
            stroke="url(#stack-ribbon-silver)"
            strokeWidth="1.25"
          />
          <path
            d="M -100 760 C 420 560, 980 420, 1580 290"
            fill="none"
            stroke="url(#stack-ribbon-teal)"
            strokeWidth="1"
          />
        </svg>
      </div>

      <div className="relative z-10 w-full max-w-7xl mx-auto">
        <div
          data-nav-anchor=""
          data-stack-heading
          className="mb-10 sm:mb-14 pb-6 border-b border-white/[0.1] flex flex-col sm:flex-row sm:items-end justify-between gap-4 will-change-transform"
        >
          <div>
            <div className="mb-4 sm:mb-6">
              <TelemetryScramble
                text="// Technical Arsenal"
                className="section-eyebrow inline-block"
              />
            </div>
            <EditorialHeading
              as="h2"
              className="font-heading italic text-white text-4xl sm:text-5xl md:text-6xl font-display-section"
            >
              The Stack
            </EditorialHeading>
          </div>
          <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-zinc-400 tabular-nums sm:pb-1">
            {totalTechCount} TECHNOLOGIES · PRODUCTION FULL-STACK &amp; AI SYSTEMS
          </p>
        </div>

        <div className="relative border-t border-b border-white/[0.08] divide-y divide-white/[0.08]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-8 -inset-y-6 -z-[1]"
            style={{
              background:
                'radial-gradient(ellipse 75% 68% at 45% 50%, rgba(5, 5, 7, 0.45) 0%, transparent 100%)',
            }}
          />
          {stackRows.map((row) => {
            const isHovered = hoveredRow === row.category;
            const isDimmed = hoveredRow !== null && !isHovered;

            return (
              <div
                key={row.category}
                data-stack-row
                onMouseEnter={() => setHoveredRow(row.category)}
                onMouseLeave={() => setHoveredRow(null)}
                onFocus={() => setHoveredRow(row.category)}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    setHoveredRow(null);
                  }
                }}
                style={{ opacity: isDimmed ? 0.38 : 1 }}
                className="relative py-5 sm:py-7 px-1 sm:px-3 grid grid-cols-1 md:grid-cols-[220px_1fr] xl:grid-cols-[225px_1fr_185px] md:items-center gap-4 xl:gap-5 will-change-transform transition-opacity duration-300"
              >
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-r from-white/[0.045] via-white/[0.02] to-transparent transition-opacity duration-300 ${
                    isHovered ? 'opacity-100' : 'opacity-0'
                  }`}
                />

                <div className="relative flex items-center justify-between md:justify-start gap-3">
                  <div className="flex items-baseline gap-2.5 min-w-0">
                    <span className="text-[11px] font-mono tabular-nums tracking-[0.16em] text-zinc-500">
                      {row.code}
                    </span>
                    <h3
                      className="font-heading italic text-xl sm:text-2xl text-white/95 heading-balance whitespace-nowrap"
                      style={{ textShadow: '0 2px 10px rgba(0, 0, 0, 0.7)' }}
                    >
                      {row.category}
                    </h3>
                  </div>
                  <span className="text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-full border border-white/[0.1] bg-white/[0.03] text-zinc-400">
                    {String(row.skills.length).padStart(2, '0')}
                  </span>
                </div>

                <ul
                  role="list"
                  className="relative flex flex-wrap xl:flex-nowrap items-center gap-1.5 lg:gap-2"
                >
                  {row.skills.map((skill) => (
                    <LiquidGlass
                      as="li"
                      key={skill}
                      refraction="hover"
                      shape="pill"
                      data-cursor="pointer"
                      className="liquid-glass-drop rounded-full px-3 xl:px-3.5 py-1.5 text-xs sm:text-[13px] text-white/95 font-body hover:text-white cursor-default whitespace-nowrap"
                    >
                      {skill}
                    </LiquidGlass>
                  ))}
                </ul>

                <div
                  className={`relative hidden xl:flex justify-end items-center text-[10.5px] font-mono uppercase tracking-[0.18em] text-right whitespace-nowrap transition-colors duration-300 ${
                    isHovered ? 'text-zinc-200' : 'text-zinc-500'
                  }`}
                >
                  {row.proof}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
