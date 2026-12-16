import { useEffect, useRef, useState } from 'react';
import { Calendar, MapPin } from 'lucide-react';
import { useDeferredGsap } from '../hooks/useDeferredGsap';
import { requestScrollTriggerRefresh } from '../lib/gsapRuntime';
import type { MouseEvent } from 'react';
import LiquidGlass, { LiquidTiltSurface } from '../components/LiquidGlass';
import EditorialHeading from '../components/EditorialHeading';
import TelemetryScramble from '../components/TelemetryScramble';
import { usePostPaintReady } from '../hooks/usePostPaintReady';

interface ExperienceItem {
  index: string;
  role: string;
  organization: string;
  period: string;
  location: string;
  credentialId?: string;
  highlights: string[];
}

const experiences: ExperienceItem[] = [
  {
    index: '01',
    role: 'Open Source Contributor',
    organization: "GirlScript Summer of Code (GSSoC '26)",
    period: 'Jun 2026 – Aug 2026',
    location: 'Remote',
    highlights: [
      'Collaborated on community-driven open-source repositories using Git and GitHub workflows.',
      'Contributed code, resolved issues, and participated in peer code reviews.',
    ],
  },
  {
    index: '02',
    role: 'ServiceNow Virtual Intern',
    organization: 'ServiceNow University (AICTE & SmartBridge)',
    period: 'Jun 2026 – Jul 2026 (10 Jun – 06 Jul)',
    location: 'Remote',
    credentialId: 'SNU2028585',
    highlights: [
      'Completed hands-on training in ServiceNow Administration, Flow Designer, Reporting, and the Automated Test Framework (ATF).',
      'Explored Agentic AI fundamentals, enterprise workflow automation, and Certified System Administrator (CSA) exam prep.',
    ],
  },
  {
    index: '03',
    role: 'Vice President',
    organization: 'Software Incubation Center (SIC), SDBC Indore',
    period: 'Jul 2025 – Jun 2026',
    location: 'Indore',
    highlights: [
      'Led student development teams, managed project roadmaps, and optimized technical workflows.',
      'Coordinated campus tech initiatives and bridged communication between developers and end users.',
    ],
  },
];

export default function ExperienceSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLOListElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (!document.fonts?.ready) {
      return () => {
        cancelled = true;
      };
    }
    document.fonts.ready.then(() => {
      if (!cancelled) {
        requestScrollTriggerRefresh();
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const postPaintReady = usePostPaintReady(210);

  useDeferredGsap(
    postPaintReady,
    ({ gsap, ScrollTrigger, scheduleScrollTriggerRefresh }) => {
      const section = sectionRef.current;
      const rail = railRef.current;
      if (!section || !rail) return;

      const cards = gsap.utils.toArray<HTMLElement>('[data-exp-card]', section);
      const spineFill = section.querySelector<HTMLElement>('[data-exp-spine-fill]');
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (spineFill) {
          gsap.fromTo(
            spineFill,
            { scaleY: 0 },
            {
              scaleY: 1,
              ease: 'none',
              force3D: true,
              scrollTrigger: {
                trigger: rail,
                start: 'top 62%',
                end: 'bottom 58%',
                scrub: 0.4,
                invalidateOnRefresh: true,
              },
            },
          );
        }

        cards.forEach((card, index) => {
          gsap.fromTo(
            card,
            { opacity: 0, y: 24, force3D: true },
            {
              opacity: 1,
              y: 0,
              duration: 0.55,
              ease: 'power3.out',
              force3D: true,
              clearProps: 'transform',
              scrollTrigger: {
                trigger: card,
                start: 'top 92%',
                once: true,
              },
            },
          );

          ScrollTrigger.create({
            trigger: card,
            start: 'top 58%',
            end: 'bottom 42%',
            onEnter: () => setActiveIndex(index),
            onEnterBack: () => setActiveIndex(index),
          });
        });

        scheduleScrollTriggerRefresh();
      });

      mm.add('(prefers-reduced-motion: reduce)', () => {
        if (spineFill) gsap.set(spineFill, { scaleY: 1, clearProps: 'transform' });
        gsap.set(cards, { opacity: 1, y: 0, clearProps: 'all' });
      });

      return () => mm.revert();
    },
    sectionRef,
    [postPaintReady],
  );

  const handleCardPointerMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <section
      id="experience"
      ref={sectionRef}
      aria-label="Experience and Leadership"
      className="relative overflow-x-clip"
    >
      <div className="relative z-10 w-full max-w-[1360px] mx-auto px-6 md:px-10 pt-16 sm:pt-20 pb-20 sm:pb-24">
        <div
          data-nav-anchor=""
          className="grid grid-cols-1 lg:grid-cols-[4fr_8fr] gap-12 lg:gap-16 items-start"
        >
          <div className="lg:sticky lg:top-24 space-y-6">
            <div>
              <div className="mb-4">
                <TelemetryScramble
                  text="// CAREER & LEADERSHIP"
                  className="section-eyebrow inline-block"
                />
              </div>
              <EditorialHeading
                as="h2"
                className="font-serif italic text-white text-[clamp(2.5rem,4.2vw,4rem)] leading-[0.98] font-display-section"
              >
                Experience &amp; Leadership
              </EditorialHeading>
            </div>

            <p className="text-white/60 max-w-[34ch] text-[15px] font-body font-light leading-relaxed prose-pretty">
              Shipping production workflows, open-source contributions, and student engineering initiatives.
            </p>

            <div>
              <LiquidGlass
                variant="strong"
                shape="pill"
                className="rounded-full px-4 py-2 inline-flex items-center gap-3.5"
              >
                <span className="inline-flex items-center gap-2 text-[11px] font-mono tabular-nums uppercase tracking-[0.16em] text-white/90">
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full bg-[#14B8A6] shadow-[0_0_8px_rgba(20,184,166,0.85)]"
                  />
                  <span>ACTIVE · {String(activeIndex + 1).padStart(2, '0')} / 03</span>
                </span>

                <span aria-hidden="true" className="flex items-center gap-1.5">
                  {experiences.map((item, idx) => (
                    <span
                      key={item.index}
                      className={`h-[2px] rounded-full transition-all duration-300 ${
                        idx === activeIndex
                          ? 'w-5 bg-[#14B8A6]'
                          : idx < activeIndex
                            ? 'w-3 bg-white/55'
                            : 'w-2.5 bg-white/20'
                      }`}
                    />
                  ))}
                </span>
              </LiquidGlass>
            </div>
          </div>

          <ol ref={railRef} role="list" className="relative pl-7 md:pl-10 space-y-5">
            <div
              aria-hidden="true"
              className="absolute left-[7px] top-3 bottom-3 w-[1px] pointer-events-none"
            >
              <div className="absolute inset-0 bg-white/[0.08]" />
              <div
                data-exp-spine-fill
                className="absolute inset-0 bg-gradient-to-b from-white/80 via-[#14B8A6] to-white/40 origin-top will-change-transform"
              />
            </div>

            {experiences.map((item, idx) => {
              const isReached = idx <= activeIndex;

              return (
                <li
                  key={`${item.role}-${item.organization}`}
                  data-exp-card
                  className="relative will-change-transform"
                >
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[25px] md:-left-[37px] top-[32px] md:top-[36px] w-[9px] h-[9px] rounded-full border transition-all duration-300 ${
                      isReached
                        ? 'bg-white border-[#14B8A6] shadow-[0_0_12px_rgba(20,184,166,0.9),0_0_20px_rgba(255,255,255,0.45)] scale-110'
                        : 'bg-[#050507] border-white/[0.22]'
                    }`}
                  />

                  <LiquidTiltSurface maxTilt={1.5}>
                    <div
                      onMouseMove={handleCardPointerMove}
                      className="group relative rounded-[22px] p-6 md:p-7 bg-white/[0.02] border border-white/[0.09] hover:border-white/[0.22] backdrop-blur-md transition-colors duration-300 overflow-hidden"
                    >
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                        style={{
                          background:
                            'radial-gradient(360px circle at var(--mx, 50%) var(--my, 50%), rgba(255, 255, 255, 0.065), rgba(20, 184, 166, 0.04) 42%, transparent 72%)',
                        }}
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-[22px]"
                        style={{
                          boxShadow:
                            'inset 1px 1px 0 rgba(255, 255, 255, 0.14), inset 0 -1px 0 rgba(255, 255, 255, 0.04)',
                        }}
                      />

                      <div className="relative flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-baseline gap-2.5">
                            <span className="text-[11px] font-mono tabular-nums tracking-[0.14em] text-white/40 flex-shrink-0">
                              {item.index}
                            </span>
                            <h3 className="font-serif italic text-2xl md:text-[28px] text-white leading-tight heading-balance">
                              {item.role}
                            </h3>
                          </div>
                          <p className="text-sm text-white/68 font-body font-normal mt-1 pl-6 prose-pretty">
                            {item.organization}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums text-white/55">
                          <span className="inline-flex items-center gap-1.5 bg-white/[0.03] border border-white/[0.08] rounded-full px-3 py-1 whitespace-nowrap">
                            <Calendar className="w-3 h-3 text-white/45" />
                            {item.period}
                          </span>
                          <span className="inline-flex items-center gap-1.5 bg-white/[0.03] border border-white/[0.08] rounded-full px-3 py-1 whitespace-nowrap">
                            <MapPin className="w-3 h-3 text-white/45" />
                            {item.location}
                          </span>
                          {item.credentialId && (
                            <span className="inline-flex items-center bg-white/[0.05] border border-white/[0.12] rounded-full px-3 py-1 text-white/75 tabular-nums whitespace-nowrap">
                              ID: {item.credentialId}
                            </span>
                          )}
                        </div>
                      </div>

                      <ul
                        role="list"
                        className="relative mt-4 pt-4 border-t border-white/[0.07] space-y-2 text-[14px] md:text-[15px] text-white/70 font-body font-light leading-relaxed"
                      >
                        {item.highlights.map((point) => (
                          <li key={point} className="flex gap-3 items-start prose-pretty">
                            <span
                              aria-hidden="true"
                              className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-gradient-to-br from-white/75 to-white/25 mt-2"
                            />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </LiquidTiltSurface>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
