import { useRef } from 'react';
import {
  gsap,
  SplitText,
  useGSAP,
  scheduleChunkedWork,
  scheduleScrollTriggerRefresh,
} from '../lib/gsapSetup';
import { usePostPaintReady } from '../hooks/usePostPaintReady';
import { Image, Film, Lightbulb } from 'lucide-react';
import FadingVideo from '../components/FadingVideo';
import LiquidGlass, { LiquidTiltSurface } from '../components/LiquidGlass';
import { useSound } from '../context/SoundContext';

const expertiseCards = [
  {
    icon: Image,
    tags: ['React.js', 'Next.js', 'Tailwind', 'Responsive UI'],
    title: 'Frontend Systems',
    desc: 'Building fast, responsive, and modern user interfaces focused on smooth user experience and clean design execution.',
  },
  {
    icon: Film,
    tags: ['Node.js', 'Express', 'FastAPI', 'MongoDB', 'REST APIs'],
    title: 'Backend Architecture',
    desc: 'Designing scalable backend systems, API architectures, database structures, and efficient server-side workflows.',
  },
  {
    icon: Lightbulb,
    tags: ['AI Tools', 'Hackathons', 'Automation', 'Problem Solving'],
    title: 'AI & Innovation',
    desc: 'Exploring AI-powered products, rapid prototyping, and practical solutions through hackathons and experimental builds.',
  },
];

export default function ExpertiseSection() {
  const wrapperRef = useRef<HTMLElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const eyebrowRef = useRef<HTMLSpanElement>(null);
  const { playPortalLock } = useSound();
  const playPortalLockRef = useRef(playPortalLock);
  playPortalLockRef.current = playPortalLock;
  const portalLockedSoundRef = useRef(false);
  const postPaintReady = usePostPaintReady(90);

  useGSAP(
    () => {
      if (!postPaintReady) return;
      const wrapper = wrapperRef.current;
      const portal = portalRef.current;
      const heading = headingRef.current;
      const eyebrow = eyebrowRef.current;
      if (!wrapper || !portal || !heading) return;

      const cards = gsap.utils.toArray<HTMLElement>('[data-expertise-card]', wrapper);
      const heroStage = document.querySelector<HTMLElement>('[data-hero-stage]');

      const mm = gsap.matchMedia();

      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        gsap.set(portal, {
          scale: 0.84,
          yPercent: 10,
          borderRadius: '32px',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'rgba(255, 255, 255, 0.18)',
          boxShadow:
            'inset 0 1px 1.5px rgba(255, 255, 255, 0.34), inset 0 -1px 1px rgba(255, 255, 255, 0.08), inset 0 0 32px rgba(255, 255, 255, 0.04), 0 24px 64px rgba(0, 0, 0, 0.7)',
          transformOrigin: '50% 100%',
          force3D: true,
        });
        gsap.set(cards, { y: 40, scale: 0.96, opacity: 0, force3D: true });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: wrapper,
            start: 'top bottom',
            end: 'bottom bottom',
            scrub: 0.65,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              if (self.progress >= 0.72 && !portalLockedSoundRef.current) {
                portalLockedSoundRef.current = true;
                if (self.direction > 0) {
                  playPortalLockRef.current();
                }
              } else if (self.progress < 0.55) {
                portalLockedSoundRef.current = false;
              }
            },
          },
        });

        tl.to(
          portal,
          {
            scale: 1,
            yPercent: 0,
            borderRadius: '0px',
            ease: 'none',
            force3D: true,
            duration: 0.55,
          },
          0,
        ).to(
          portal,
          {
            borderColor: 'rgba(255, 255, 255, 0)',
            boxShadow:
              'inset 0 1px 1.5px rgba(255, 255, 255, 0), inset 0 -1px 1px rgba(255, 255, 255, 0), inset 0 0 32px rgba(255, 255, 255, 0), 0 24px 64px rgba(0, 0, 0, 0)',
            ease: 'power1.out',
            duration: 0.15,
          },
          0.42,
        );

        if (heroStage) {
          tl.fromTo(
            heroStage,
            { scale: 1, opacity: 1, yPercent: 0, force3D: true },
            { scale: 0.94, opacity: 0, yPercent: -8, ease: 'none', force3D: true, duration: 0.35 },
            0,
          );
        }

        tl.to(
          cards,
          {
            y: 0,
            scale: 1,
            opacity: 1,
            ease: 'power2.out',
            stagger: 0.12,
            force3D: true,
            duration: 0.22,
          },
          0.52,
        );

        if (eyebrow) {
          gsap.to(eyebrow, {
            duration: 0.75,
            ease: 'none',
            scrambleText: {
              text: '// EXPERTISE',
              chars: '0123456789/—_ABCDEFGHIJKLMNOPQRSTUVWXYZ',
              revealDelay: 0.1,
              speed: 0.65,
            },
            scrollTrigger: {
              trigger: wrapper,
              start: 'top 14%',
              once: true,
            },
          });
        }

        let cancelled = false;
        const initSplit = () => {
          if (cancelled || !headingRef.current) return;
          SplitText.create(heading, {
            type: 'lines',
            mask: 'lines',
            autoSplit: true,
            aria: 'auto',
            onSplit: (self) => {
              self.masks.forEach((m) => m.classList.add('editorial-line-mask'));
              gsap.set(heading, { autoAlpha: 1 });
              return gsap.from(self.lines, {
                yPercent: 112,
                rotateZ: 0.8,
                stagger: 0.085,
                ease: 'power2.out',
                force3D: true,
                scrollTrigger: {
                  trigger: wrapper,
                  start: 'top 5%',
                  end: 'top -42%',
                  scrub: 0.65,
                  invalidateOnRefresh: true,
                },
              });
            },
          });
          if (!cancelled) scheduleScrollTriggerRefresh();
        };

        if (document.fonts?.ready) {
          document.fonts.ready.then(() =>
            scheduleChunkedWork(initSplit, () => cancelled || !headingRef.current),
          );
        } else {
          scheduleChunkedWork(initSplit, () => cancelled || !headingRef.current);
        }

        return () => {
          cancelled = true;
        };
      });

      mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
        gsap.set(portal, { clearProps: 'all' });
        if (heroStage) gsap.set(heroStage, { clearProps: 'all' });

        if (eyebrow) {
          gsap.to(eyebrow, {
            duration: 0.7,
            ease: 'none',
            scrambleText: {
              text: '// EXPERTISE',
              chars: '0123456789/—_ABCDEFGHIJKLMNOPQRSTUVWXYZ',
              revealDelay: 0.1,
              speed: 0.65,
            },
            scrollTrigger: {
              trigger: wrapper,
              start: 'top 84%',
              once: true,
            },
          });
        }

        let cancelled = false;
        const initMobileSplit = () => {
          if (cancelled || !headingRef.current) return;
          SplitText.create(heading, {
            type: 'lines',
            mask: 'lines',
            autoSplit: true,
            aria: 'auto',
            onSplit: (self) => {
              self.masks.forEach((m) => m.classList.add('editorial-line-mask'));
              gsap.set(heading, { autoAlpha: 1 });
              return gsap.from(self.lines, {
                yPercent: 112,
                rotateZ: 0.8,
                duration: 0.85,
                stagger: 0.085,
                ease: 'power4.out',
                clearProps: 'transform',
                scrollTrigger: {
                  trigger: wrapper,
                  start: 'top 82%',
                  once: true,
                },
              });
            },
          });
        };

        if (document.fonts?.ready) {
          document.fonts.ready.then(() =>
            scheduleChunkedWork(initMobileSplit, () => cancelled || !headingRef.current),
          );
        } else {
          scheduleChunkedWork(initMobileSplit, () => cancelled || !headingRef.current);
        }

        gsap.fromTo(
          cards,
          { y: 28, scale: 0.97, opacity: 0, force3D: true },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.6,
            stagger: 0.1,
            ease: 'power2.out',
            force3D: true,
            scrollTrigger: {
              trigger: wrapper,
              start: 'top 74%',
              once: true,
            },
          },
        );

        return () => {
          cancelled = true;
        };
      });

      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set([portal, heading, ...cards], {
          autoAlpha: 1,
          clearProps: 'all',
        });
        if (heroStage) gsap.set(heroStage, { clearProps: 'all' });
      });

      return () => mm.revert();
    },
    { scope: wrapperRef, dependencies: [postPaintReady] },
  );

  return (
    <section
      id="expertise"
      ref={wrapperRef}
      aria-label="Development Expertise — Frontend, Backend & AI"
      className="relative z-[2] w-full lg:min-h-[190vh]"
    >
      <div className="w-full lg:sticky lg:top-0 lg:h-screen flex items-center justify-center">
        <div
          ref={portalRef}
          className="relative w-full py-16 sm:py-28 lg:py-16 lg:pt-20 lg:h-full flex flex-col justify-center overflow-hidden bg-[#050507] lg:will-change-transform"
        >
          <FadingVideo
            src={import.meta.env.VITE_EXPERTISE_VIDEO_URL}
            className="z-0"
            style={{
              filter: 'grayscale(88%) contrast(1.22) brightness(0.45)',
              objectPosition: 'center center',
              transform: 'scale(1.02)',
            }}
            maxOpacity={0.55}
            fadeTop={24}
            fadeBottom={24}
            playbackRate={0.45}
            deferUntilScroll
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1]"
            style={{
              background: 'radial-gradient(circle, transparent 35%, rgba(5, 5, 7, 0.85) 100%)',
            }}
          />

          <div className="relative z-10 px-6 sm:px-8 md:px-16 lg:px-20 flex flex-col container mx-auto">
            <div className="mb-8 sm:mb-12">
              <span
                ref={eyebrowRef}
                className="section-eyebrow mb-4 sm:mb-6 inline-block"
              >
                // EXPERTISE
              </span>
              <h2
                ref={headingRef}
                style={{ visibility: 'hidden' }}
                className="font-heading italic text-white text-4xl sm:text-6xl md:text-7xl lg:text-[6.5rem] font-display-section"
              >
                Development <br />&amp; Engineering
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
              {expertiseCards.map((card) => {
                const Icon = card.icon;
                return (
                  <div key={card.title} data-expertise-card className="h-full will-change-transform">
                    <LiquidTiltSurface
                      maxTilt={4}
                      microParallaxSelector="[data-tilt-depth]"
                      microParallaxPx={4}
                      className="h-full"
                    >
                      <LiquidGlass
                        refraction="none"
                        shape="rounded"
                        className="rounded-[1.25rem] p-5 sm:p-6 h-full flex flex-col justify-between gap-6 group hover:bg-white/[0.03]"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div
                            data-tilt-depth
                            className="w-9 h-9 sm:w-11 sm:h-11 liquid-glass rounded-[0.75rem] flex items-center justify-center text-white flex-shrink-0"
                          >
                            <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                          </div>
                          <div className="flex flex-wrap justify-end gap-1 sm:gap-1.5 max-w-[70%]">
                            {card.tags.map((tag) => (
                              <span
                                key={tag}
                                className="liquid-glass rounded-full px-2 sm:px-3 py-0.5 sm:py-1 text-[9px] sm:text-[10px] text-white/80 font-body whitespace-nowrap"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div>
                          <h3
                            data-tilt-depth
                            className="font-heading italic text-2xl sm:text-3xl md:text-4xl text-white tracking-[-0.025em] leading-[1.04] heading-balance"
                          >
                            {card.title}
                          </h3>
                          <p className="mt-2 sm:mt-3 text-xs sm:text-sm text-zinc-300 font-body font-light leading-relaxed max-w-[34ch] prose-pretty">
                            {card.desc}
                          </p>
                        </div>
                      </LiquidGlass>
                    </LiquidTiltSurface>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
