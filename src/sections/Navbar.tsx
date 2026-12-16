import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { GlassLens } from '@/components/liquid-glass/glass-lens';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import { usePreloader } from '../context/PreloaderContext';
import { useSound } from '../context/SoundContext';
import { gsap, ScrollTrigger, useGSAP, scheduleScrollTriggerRefresh } from '../lib/gsapSetup';
import { forceMountSection } from '../lib/sectionPrewarm';
import { preloadResumeViewer } from '../lib/resumePrewarm';
import { usePostPaintReady } from '../hooks/usePostPaintReady';

type NavSectionTarget =
  | 'portfolio'
  | 'expertise'
  | 'about'
  | 'experience'
  | 'stack'
  | 'archives'
  | 'hackathons'
  | 'resume';

type SectionId = NavSectionTarget | 'contact';

const navLinks: ReadonlyArray<{ name: string; target: NavSectionTarget }> = [
  { name: 'Portfolio', target: 'portfolio' },
  { name: 'Expertise', target: 'expertise' },
  { name: 'About', target: 'about' },
  { name: 'Experience', target: 'experience' },
  { name: 'Tech Stack', target: 'stack' },
  { name: 'Projects', target: 'archives' },
  { name: 'Hackathons', target: 'hackathons' },
  { name: 'Résumé', target: 'resume' },
];

const SCROLL_INTERRUPT_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  ' ',
  'Spacebar',
]);

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionId>('portfolio');
  const [hoveredSection, setHoveredSection] = useState<NavSectionTarget | null>(null);

  const navRootRef = useRef<HTMLElement>(null);

  const activeSectionRef = useRef<SectionId>('portfolio');
  const isProgrammaticScrollRef = useRef(false);
  const lockTimeoutRef = useRef<number | null>(null);
  const settleTimeoutRef = useRef<number | null>(null);
  const spyDebounceRef = useRef<number | null>(null);
  const mobileDelayTimeoutRef = useRef<number | null>(null);
  const interruptCleanupRef = useRef<(() => void) | null>(null);
  const spyTriggersRef = useRef<Array<{ id: SectionId; trigger: ScrollTrigger }>>([]);

  const { scrollToSection } = useSmoothScroll();
  const { isPreloaderDone } = usePreloader();
  const { playGlassClick } = useSound();
  const hasEnteredNavRef = useRef(false);
  const postPaintReady = usePostPaintReady(80);

  const lensTarget: NavSectionTarget | null =
    hoveredSection ?? (activeSection === 'contact' ? null : activeSection);

  useLayoutEffect(() => {
    const navEl = navRootRef.current;
    if (!navEl) return;

    if (prefersReducedMotion()) {
      gsap.set(navEl, { y: 0, autoAlpha: 1, clearProps: 'transform,opacity,visibility' });
      return;
    }

    if (!isPreloaderDone) {
      gsap.set(navEl, { y: -18, autoAlpha: 0 });
      return;
    }

    if (hasEnteredNavRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        navEl,
        { y: -18, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: 0.75,
          delay: 0.1,
          ease: 'power3.out',
          clearProps: 'transform',
          onComplete: () => {
            hasEnteredNavRef.current = true;
          },
        },
      );
    }, navEl);

    return () => ctx.revert();
  }, [isPreloaderDone]);

  const resolveCurrentSpySection = useCallback((): SectionId | null => {
    const activeMatch = spyTriggersRef.current.find((entry) => entry.trigger.isActive);
    if (activeMatch) return activeMatch.id;

    const contactEntry = spyTriggersRef.current.find((entry) => entry.id === 'contact');
    if (contactEntry && window.scrollY >= contactEntry.trigger.start) {
      return 'contact';
    }

    return null;
  }, []);

  const clearProgrammaticLock = useCallback(
    (syncToScroll = false) => {
      if (lockTimeoutRef.current !== null) {
        window.clearTimeout(lockTimeoutRef.current);
        lockTimeoutRef.current = null;
      }
      if (settleTimeoutRef.current !== null) {
        window.clearTimeout(settleTimeoutRef.current);
        settleTimeoutRef.current = null;
      }
      if (mobileDelayTimeoutRef.current !== null) {
        window.clearTimeout(mobileDelayTimeoutRef.current);
        mobileDelayTimeoutRef.current = null;
      }
      interruptCleanupRef.current?.();
      interruptCleanupRef.current = null;
      isProgrammaticScrollRef.current = false;

      if (syncToScroll) {
        const current = resolveCurrentSpySection();
        if (current && current !== activeSectionRef.current) {
          activeSectionRef.current = current;
          setActiveSection(current);
        }
      }
    },
    [resolveCurrentSpySection],
  );

  const prewarmTarget = useCallback((target: SectionId) => {
    if (target === 'hackathons' || target === 'contact' || target === 'archives') {
      forceMountSection(target);
    } else if (target === 'resume') {
      void preloadResumeViewer().then(() => {
        window.dispatchEvent(new CustomEvent('sujal:resume-prewarm'));
      });
    }
  }, []);

  const handleNavClick = useCallback(
    (target: SectionId, delayMs = 0, onArrival?: () => void) => {
      prewarmTarget(target);
      clearProgrammaticLock(false);

      isProgrammaticScrollRef.current = true;
      activeSectionRef.current = target;
      setActiveSection(target);

      const onInterrupt = () => clearProgrammaticLock(true);
      const onKeyDown = (event: KeyboardEvent) => {
        if (SCROLL_INTERRUPT_KEYS.has(event.key)) {
          onInterrupt();
        }
      };

      window.addEventListener('wheel', onInterrupt, { passive: true, once: true });
      window.addEventListener('touchstart', onInterrupt, { passive: true, once: true });
      window.addEventListener('keydown', onKeyDown);

      interruptCleanupRef.current = () => {
        window.removeEventListener('wheel', onInterrupt);
        window.removeEventListener('touchstart', onInterrupt);
        window.removeEventListener('keydown', onKeyDown);
      };

      const startScroll = () => {
        scrollToSection(target, {
          duration: 1.25,
          onComplete: () => {
            if (settleTimeoutRef.current !== null) {
              window.clearTimeout(settleTimeoutRef.current);
            }
            settleTimeoutRef.current = window.setTimeout(() => {
              clearProgrammaticLock(false);
              onArrival?.();
            }, 650);
          },
        });
      };

      if (delayMs > 0) {
        mobileDelayTimeoutRef.current = window.setTimeout(startScroll, delayMs);
      } else {
        startScroll();
      }

      lockTimeoutRef.current = window.setTimeout(() => {
        clearProgrammaticLock(true);
      }, delayMs + 2100);
    },
    [clearProgrammaticLock, prewarmTarget, scrollToSection],
  );

  useEffect(() => {
    const onNavJump = (event: Event) => {
      const detail = (
        event as CustomEvent<{ target?: SectionId; onArrival?: () => void }>
      ).detail;
      if (!detail?.target) return;
      handleNavClick(detail.target, 0, detail.onArrival);
    };

    window.addEventListener('sujal:nav-jump', onNavJump);
    return () => {
      window.removeEventListener('sujal:nav-jump', onNavJump);
      if (spyDebounceRef.current !== null) window.clearTimeout(spyDebounceRef.current);
      clearProgrammaticLock(false);
    };
  }, [clearProgrammaticLock, handleNavClick]);

  useEffect(() => {
    activeSectionRef.current = activeSection;
  }, [activeSection]);

  useGSAP(
    () => {
      if (!postPaintReady) return;
      const created: Array<{ id: SectionId; trigger: ScrollTrigger }> = [];

      const activateFromSpy = (id: SectionId) => {
        if (isProgrammaticScrollRef.current) return;
        if (spyDebounceRef.current !== null) {
          window.clearTimeout(spyDebounceRef.current);
        }
        spyDebounceRef.current = window.setTimeout(() => {
          if (isProgrammaticScrollRef.current) return;
          if (activeSectionRef.current !== id) {
            activeSectionRef.current = id;
            setActiveSection(id);
          }
        }, 65);
      };

      const portfolioEl = document.getElementById('portfolio');
      const expertiseEl = document.getElementById('expertise');
      const heroTriggerEl = portfolioEl?.parentElement ?? portfolioEl;

      if (heroTriggerEl) {
        const st = ScrollTrigger.create({
          trigger: heroTriggerEl,
          start: 'top 45%',
          ...(expertiseEl ? { endTrigger: expertiseEl, end: 'top 45%' } : { end: 'bottom 45%' }),
          refreshPriority: -10,
          onEnter: () => activateFromSpy('portfolio'),
          onEnterBack: () => activateFromSpy('portfolio'),
        });
        created.push({ id: 'portfolio', trigger: st });
      }

      const sectionOrder: Exclude<SectionId, 'portfolio'>[] = [
        'expertise',
        'about',
        'experience',
        'stack',
        'archives',
        'hackathons',
        'resume',
        'contact',
      ];

      sectionOrder.forEach((id) => {
        const trigger = document.getElementById(id);
        if (!trigger) return;

        const st = ScrollTrigger.create({
          trigger,
          start: 'top 45%',
          end: 'bottom 45%',
          refreshPriority: -10,
          onEnter: () => activateFromSpy(id),
          onEnterBack: () => activateFromSpy(id),
        });
        created.push({ id, trigger: st });
      });

      spyTriggersRef.current = created;

      const syncInitialState = () => {
        if (isProgrammaticScrollRef.current) return;
        const matched = resolveCurrentSpySection() ?? 'portfolio';
        activeSectionRef.current = matched;
        setActiveSection(matched);
        scheduleScrollTriggerRefresh();
      };

      syncInitialState();

      let cancelled = false;
      const onFontsReady = () => {
        if (cancelled) return;
        scheduleScrollTriggerRefresh();
      };

      if (document.fonts?.ready) {
        document.fonts.ready.then(onFontsReady);
      }

      return () => {
        cancelled = true;
        if (spyDebounceRef.current !== null) {
          window.clearTimeout(spyDebounceRef.current);
          spyDebounceRef.current = null;
        }
        spyTriggersRef.current = [];
        created.forEach(({ trigger }) => trigger.kill());
      };
    },
    { scope: navRootRef, dependencies: [postPaintReady] },
  );

  return (
    <>
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 z-40 pointer-events-none"
        style={{
          height: '112px',
          background:
            'linear-gradient(180deg, rgba(5, 5, 7, 0.54) 0%, rgba(5, 5, 7, 0.22) 55%, transparent 100%)',
        }}
      />
      <nav
        ref={navRootRef}
        className="fixed top-4 left-0 right-0 z-50 px-6 sm:px-8 lg:px-10 xl:px-16 flex items-center justify-between pointer-events-none"
      >
        <GlassButton
          size="md"
          tint={0.35}
          aria-label="Scroll to top"
          data-cursor-magnetic=""
          onClick={() => handleNavClick('portfolio')}
          className="w-10 !px-0 pointer-events-auto group text-white"
        >
          <span
            aria-hidden="true"
            className="font-heading italic text-xl lowercase transform -translate-y-0.5 group-hover:scale-110 transition-transform"
          >
            ss
          </span>
        </GlassButton>

        <div className="hidden lg:flex items-center gap-2.5 pointer-events-auto">
          <div
            role="tablist"
            aria-label="Primary navigation"
            data-glass-host=""
            onMouseLeave={() => setHoveredSection(null)}
            className="relative isolate inline-flex items-center gap-1 rounded-full bg-[#080A0F]/45 backdrop-blur-md border border-white/[0.12] p-1 shadow-[0_12px_36px_rgba(0,0,0,0.5)]"
          >
            <GlassLens value={lensTarget} landingGlow={false} darkObsidian />

            {navLinks.map((link) => {
              const isSelected = lensTarget === link.target;
              const isCurrentSection = activeSection === link.target;
              return (
                <a
                  key={link.target}
                  href={`#${link.target}`}
                  role="tab"
                  aria-selected={isSelected}
                  aria-current={isCurrentSection ? 'location' : undefined}
                  onMouseEnter={() => {
                    setHoveredSection(link.target);
                    prewarmTarget(link.target);
                  }}
                  onPointerEnter={() => prewarmTarget(link.target)}
                  onPointerDown={() => prewarmTarget(link.target)}
                  onFocus={() => {
                    setHoveredSection(link.target);
                    prewarmTarget(link.target);
                  }}
                  onBlur={() => setHoveredSection(null)}
                  onClick={(e) => {
                    e.preventDefault();
                    prewarmTarget(link.target);
                    playGlassClick();
                    handleNavClick(link.target);
                  }}
                  className={`relative h-8 px-3.5 rounded-full inline-flex items-center justify-center text-[13px] font-medium font-body whitespace-nowrap cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-[#3291FF] ${
                    isSelected
                      ? 'text-white [[data-glass-traveling]_&]:text-white/60'
                      : 'text-white/60 hover:text-white/90'
                  }`}
                >
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      data-glass-highlight=""
                      className="pointer-events-none absolute inset-0 -z-10 rounded-full bg-neutral-800/90 [[data-glass-moving]_&]:opacity-0"
                    />
                  )}
                  <span className="relative z-20">{link.name}</span>
                </a>
              );
            })}
          </div>

          <GlassButton
            size="md"
            material="tinted"
            icon={<ArrowUpRight />}
            aria-current={activeSection === 'contact' ? 'location' : undefined}
            data-contact-active={activeSection === 'contact' ? 'true' : 'false'}
            onMouseEnter={() => prewarmTarget('contact')}
            onPointerDown={() => prewarmTarget('contact')}
            onFocus={() => prewarmTarget('contact')}
            onClick={() => {
              prewarmTarget('contact');
              handleNavClick('contact');
            }}
            className={`bg-white text-black whitespace-nowrap ${
              activeSection === 'contact' ? 'nav-cta-contact-halo' : ''
            }`}
          >
            Get In Touch
          </GlassButton>
        </div>

        <GlassButton
          size="md"
          tint={0.35}
          onClick={() => setMobileMenuOpen(true)}
          className="lg:hidden w-10 !px-0 pointer-events-auto text-white"
          aria-label="Open navigation menu"
        >
          <Menu />
        </GlassButton>

        <div className="hidden lg:block lg:w-[140px] xl:w-[240px] h-10 shrink-0 invisible pointer-events-none" />
      </nav>

      <motion.div
        initial={false}
        animate={
          mobileMenuOpen
            ? { opacity: 1, pointerEvents: 'auto' as const }
            : { opacity: 0, pointerEvents: 'none' as const }
        }
        transition={{ duration: 0.3 }}
        className="fixed inset-0 z-[60] lg:hidden"
      >
        <div
          className="absolute inset-0 bg-black/80 backdrop-blur-2xl"
          onClick={() => setMobileMenuOpen(false)}
        />
        <motion.div
          initial={false}
          animate={mobileMenuOpen ? { x: 0 } : { x: '100%' }}
          transition={{ type: 'spring', damping: 30, stiffness: 300 }}
          className="absolute right-0 top-0 bottom-0 w-[85%] max-w-sm bg-black/60 backdrop-blur-3xl border-l border-white/5 flex flex-col"
        >
          <div className="flex items-center justify-between px-6 pt-5 pb-4">
            <span className="text-[10px] uppercase tracking-widest text-white/30 font-body">
              Navigation
            </span>
            <GlassButton
              size="md"
              tint={0.35}
              onClick={() => setMobileMenuOpen(false)}
              className="w-10 !px-0 text-white"
              aria-label="Close navigation menu"
            >
              <X />
            </GlassButton>
          </div>
          <nav className="flex-1 flex flex-col px-6 pt-4 gap-1">
            {navLinks.map((link, i) => {
              const isActive = activeSection === link.target;
              return (
                <motion.button
                  key={link.name}
                  type="button"
                  aria-current={isActive ? 'location' : undefined}
                  onPointerEnter={() => prewarmTarget(link.target)}
                  onPointerDown={() => prewarmTarget(link.target)}
                  onClick={() => {
                    prewarmTarget(link.target);
                    setMobileMenuOpen(false);
                    handleNavClick(link.target, 300);
                  }}
                  initial={false}
                  animate={mobileMenuOpen ? { opacity: 1, x: 0 } : { opacity: 0, x: 30 }}
                  transition={{ duration: 0.3, delay: mobileMenuOpen ? 0.1 + i * 0.05 : 0 }}
                  className={`py-4 text-2xl font-heading italic transition-colors border-b border-white/5 flex items-center justify-between group w-full text-left cursor-pointer ${
                    isActive ? 'text-white' : 'text-white/65 hover:text-white'
                  }`}
                >
                  {link.name}
                  <ArrowUpRight
                    className={`w-4 h-4 transition-colors ${
                      isActive ? 'text-white/80' : 'text-white/20 group-hover:text-white/60'
                    }`}
                  />
                </motion.button>
              );
            })}
          </nav>
          <div className="px-6 pb-8 pt-4 flex flex-col gap-4">
            <GlassButton
              size="lg"
              material="tinted"
              icon={<ArrowUpRight />}
              aria-current={activeSection === 'contact' ? 'location' : undefined}
              onPointerDown={() => prewarmTarget('contact')}
              onClick={() => {
                prewarmTarget('contact');
                setMobileMenuOpen(false);
                handleNavClick('contact', 300);
              }}
              className={`bg-white text-black w-full ${
                activeSection === 'contact' ? 'nav-cta-contact-halo' : ''
              }`}
            >
              Get In Touch
            </GlassButton>
            <div className="flex items-center justify-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
              </span>
              <span className="text-xs font-body text-green-400/80">Available for Hire</span>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </>
  );
}
