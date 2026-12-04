import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import LiquidGlass from '../components/LiquidGlass';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import { usePreloader } from '../context/PreloaderContext';
import { gsap, ScrollTrigger, useGSAP, scheduleScrollTriggerRefresh } from '../lib/gsapSetup';

type NavSectionTarget =
  | 'portfolio'
  | 'expertise'
  | 'about'
  | 'experience'
  | 'stack'
  | 'archives'
  | 'hackathons';

type SectionId = NavSectionTarget | 'contact';

const navLinks: ReadonlyArray<{ name: string; target: NavSectionTarget }> = [
  { name: 'Portfolio', target: 'portfolio' },
  { name: 'Expertise', target: 'expertise' },
  { name: 'About', target: 'about' },
  { name: 'Experience', target: 'experience' },
  { name: 'Tech Stack', target: 'stack' },
  { name: 'Projects', target: 'archives' },
  { name: 'Hackathons', target: 'hackathons' },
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

  const navRootRef = useRef<HTMLElement>(null);
  const linksContainerRef = useRef<HTMLDivElement>(null);
  const activePillRef = useRef<HTMLDivElement>(null);
  const activePillSheenRef = useRef<HTMLSpanElement>(null);
  const hoverPillRef = useRef<HTMLDivElement>(null);
  const linkRefs = useRef<Map<NavSectionTarget, HTMLButtonElement>>(new Map());

  const activeSectionRef = useRef<SectionId>('portfolio');
  const lockedSectionRef = useRef<SectionId | null>(null);
  const lockTimeoutRef = useRef<number | null>(null);
  const mobileDelayTimeoutRef = useRef<number | null>(null);
  const interruptCleanupRef = useRef<(() => void) | null>(null);
  const hasPositionedPillRef = useRef(false);
  const hoverVisibleRef = useRef(false);
  const hoveredTargetRef = useRef<NavSectionTarget | null>(null);
  const spyTriggersRef = useRef<Array<{ id: SectionId; trigger: ScrollTrigger }>>([]);

  const { scrollToSection } = useSmoothScroll();
  const { isPreloaderDone } = usePreloader();
  const hasEnteredNavRef = useRef(false);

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

  const syncActivePill = useCallback((section: SectionId, immediate = false) => {
    const pill = activePillRef.current;
    if (!pill) return;

    const reduced = prefersReducedMotion();

    if (section === 'contact') {
      if (!hasPositionedPillRef.current || immediate) {
        gsap.set(pill, { opacity: 0, scale: 0.92 });
      } else {
        gsap.to(pill, {
          opacity: 0,
          scale: 0.92,
          duration: reduced ? 0.15 : 0.36,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      }
      return;
    }

    const btn = linkRefs.current.get(section);
    if (!btn || btn.offsetWidth <= 0) return;

    const targetLeft = btn.offsetLeft;
    const targetWidth = btn.offsetWidth;

    if (!hasPositionedPillRef.current || immediate) {
      gsap.set(pill, {
        x: targetLeft,
        width: targetWidth,
        opacity: 1,
        scale: 1,
      });
      hasPositionedPillRef.current = true;
      return;
    }

    gsap.to(pill, {
      x: targetLeft,
      width: targetWidth,
      opacity: 1,
      scale: 1,
      duration: reduced ? 0.15 : 0.55,
      ease: 'expo.out',
      overwrite: 'auto',
    });

    const sheen = activePillSheenRef.current;
    if (sheen && !reduced) {
      gsap.fromTo(
        sheen,
        { opacity: 0, xPercent: -45 },
        {
          keyframes: [
            { opacity: 0.95, xPercent: 0, duration: 0.2 },
            { opacity: 0, xPercent: 45, duration: 0.28 },
          ],
          ease: 'power2.out',
          overwrite: 'auto',
        },
      );
    }
  }, []);

  const hideHoverPill = useCallback(() => {
    hoveredTargetRef.current = null;
    hoverVisibleRef.current = false;
    const hoverPill = hoverPillRef.current;
    if (!hoverPill) return;
    const reduced = prefersReducedMotion();
    gsap.to(hoverPill, {
      opacity: 0,
      scale: 0.96,
      duration: reduced ? 0.1 : 0.25,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  }, []);

  const handleLinkMouseEnter = useCallback(
    (target: NavSectionTarget) => {
      hoveredTargetRef.current = target;
      const hoverPill = hoverPillRef.current;
      const btn = linkRefs.current.get(target);
      if (!hoverPill || !btn || btn.offsetWidth <= 0) return;

      if (activeSectionRef.current === target) {
        hideHoverPill();
        return;
      }

      const reduced = prefersReducedMotion();
      const targetLeft = btn.offsetLeft;
      const targetWidth = btn.offsetWidth;

      if (!hoverVisibleRef.current) {
        gsap.set(hoverPill, {
          x: targetLeft,
          width: targetWidth,
          opacity: 0,
          scale: 0.96,
        });
        gsap.to(hoverPill, {
          opacity: 1,
          scale: 1,
          duration: reduced ? 0.12 : 0.24,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      } else {
        gsap.to(hoverPill, {
          x: targetLeft,
          width: targetWidth,
          opacity: 1,
          scale: 1,
          duration: reduced ? 0.15 : 0.35,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      }

      hoverVisibleRef.current = true;
    },
    [hideHoverPill],
  );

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
      if (mobileDelayTimeoutRef.current !== null) {
        window.clearTimeout(mobileDelayTimeoutRef.current);
        mobileDelayTimeoutRef.current = null;
      }
      interruptCleanupRef.current?.();
      interruptCleanupRef.current = null;
      lockedSectionRef.current = null;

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

  const handleNavClick = useCallback(
    (target: SectionId, delayMs = 0, onArrival?: () => void) => {
      clearProgrammaticLock(false);

      lockedSectionRef.current = target;
      activeSectionRef.current = target;
      setActiveSection(target);

      if (hoveredTargetRef.current === target) {
        hideHoverPill();
      }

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
          duration: 1.4,
          onComplete: () => {
            clearProgrammaticLock(false);
            onArrival?.();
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
      }, delayMs + 1900);
    },
    [clearProgrammaticLock, hideHoverPill, scrollToSection],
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
      clearProgrammaticLock(false);
    };
  }, [clearProgrammaticLock, handleNavClick]);

  useLayoutEffect(() => {
    activeSectionRef.current = activeSection;
    syncActivePill(activeSection, false);
  }, [activeSection, syncActivePill]);

  useGSAP(
    () => {
      const created: Array<{ id: SectionId; trigger: ScrollTrigger }> = [];

      const activateFromSpy = (id: SectionId) => {
        if (lockedSectionRef.current !== null && lockedSectionRef.current !== id) {
          return;
        }
        if (activeSectionRef.current !== id) {
          activeSectionRef.current = id;
          setActiveSection(id);
        }
        if (hoveredTargetRef.current === id) {
          hideHoverPill();
        }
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
        if (lockedSectionRef.current !== null) return;
        const matched = resolveCurrentSpySection() ?? 'portfolio';
        activeSectionRef.current = matched;
        setActiveSection(matched);
        syncActivePill(matched, true);
        scheduleScrollTriggerRefresh();
      };

      syncInitialState();

      let cancelled = false;
      const onFontsReady = () => {
        if (cancelled) return;
        scheduleScrollTriggerRefresh();
        syncActivePill(activeSectionRef.current, true);
      };

      if (document.fonts?.ready) {
        document.fonts.ready.then(onFontsReady);
      }

      return () => {
        cancelled = true;
        spyTriggersRef.current = [];
        created.forEach(({ trigger }) => trigger.kill());
      };
    },
    { scope: navRootRef },
  );

  useEffect(() => {
    const container = linksContainerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;

    const ro = new ResizeObserver(() => {
      syncActivePill(activeSectionRef.current, true);
    });

    ro.observe(container);
    return () => ro.disconnect();
  }, [syncActivePill]);

  return (
    <>
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 z-40 pointer-events-none"
        style={{
          height: '120px',
          background: 'linear-gradient(180deg, #050507 0%, rgba(5, 5, 7, 0.85) 45%, transparent 100%)',
        }}
      />
      <nav
        ref={navRootRef}
        className="fixed top-4 left-0 right-0 z-50 px-6 sm:px-8 lg:px-16 flex items-center justify-between pointer-events-none"
      >
        <LiquidGlass
          as="button"
          type="button"
          aria-label="Scroll to top"
          shape="circle"
          data-cursor-magnetic=""
          onClick={() => handleNavClick('portfolio')}
          className="w-12 h-12 rounded-full flex items-center justify-center pointer-events-auto cursor-pointer group text-white"
        >
          <span className="font-heading italic text-2xl lowercase transform -translate-y-0.5 group-hover:scale-110 transition-transform">ss</span>
        </LiquidGlass>

        <div className="relative hidden lg:flex p-1.5 pointer-events-auto rounded-full items-center">
          <LiquidGlass
            shape="pill"
            interactive={false}
            sheen={false}
            glint={false}
            aria-hidden="true"
            className="inset-0 -z-10 rounded-full pointer-events-none"
            style={{ position: 'absolute' }}
          />
          <div
            ref={linksContainerRef}
            onMouseLeave={hideHoverPill}
            className="relative flex items-center"
          >
            <div
              ref={hoverPillRef}
              aria-hidden="true"
              className="nav-hover-glass-pill pointer-events-none absolute top-0 bottom-0 left-0 z-0 rounded-full opacity-0"
            />

            <div
              ref={activePillRef}
              aria-hidden="true"
              className="nav-active-glass-pill pointer-events-none absolute top-0 bottom-0 left-0 z-0 rounded-full opacity-0"
            >
              <span
                ref={activePillSheenRef}
                aria-hidden="true"
                className="pointer-events-none absolute top-0 inset-x-2 h-[2px] rounded-full opacity-0 will-change-transform"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 0%, rgba(226, 232, 240, 0.85) 50%, transparent 100%)',
                }}
              />
            </div>

            {navLinks.map((link) => {
              const isActive = activeSection === link.target;
              return (
                <button
                  key={link.name}
                  ref={(el) => {
                    if (el) linkRefs.current.set(link.target, el);
                    else linkRefs.current.delete(link.target);
                  }}
                  type="button"
                  aria-current={isActive ? 'location' : undefined}
                  onClick={() => handleNavClick(link.target)}
                  onMouseEnter={() => handleLinkMouseEnter(link.target)}
                  className={`relative px-3 py-2 text-sm font-medium font-body transition-colors duration-300 cursor-pointer ${
                    isActive
                      ? 'text-white'
                      : 'text-[rgba(255,255,255,0.58)] hover:text-[rgba(255,255,255,0.92)]'
                  }`}
                >
                  <span className="relative z-10">{link.name}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-current={activeSection === 'contact' ? 'location' : undefined}
            data-contact-active={activeSection === 'contact' ? 'true' : 'false'}
            onClick={() => handleNavClick('contact')}
            onMouseEnter={hideHoverPill}
            className={`relative bg-white text-black px-4 py-2 rounded-full text-sm font-semibold flex items-center gap-1.5 ml-1.5 whitespace-nowrap liquid-glass-magnetic cursor-pointer z-10 transition-shadow duration-300 ${
              activeSection === 'contact' ? 'nav-cta-contact-halo' : ''
            }`}
          >
            Get In Touch <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>

        <LiquidGlass
          as="button"
          type="button"
          shape="circle"
          refraction="none"
          onClick={() => setMobileMenuOpen(true)}
          className="lg:hidden w-12 h-12 rounded-full flex items-center justify-center pointer-events-auto cursor-pointer"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5 text-white" />
        </LiquidGlass>

        <div className="w-12 h-12 invisible hidden lg:block" />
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
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="w-10 h-10 liquid-glass flex items-center justify-center cursor-pointer"
              aria-label="Close navigation menu"
            >
              <X className="w-5 h-5 text-white" />
            </button>
          </div>
          <nav className="flex-1 flex flex-col px-6 pt-4 gap-1">
            {navLinks.map((link, i) => {
              const isActive = activeSection === link.target;
              return (
                <motion.button
                  key={link.name}
                  type="button"
                  aria-current={isActive ? 'location' : undefined}
                  onClick={() => {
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
            <button
              type="button"
              aria-current={activeSection === 'contact' ? 'location' : undefined}
              onClick={() => {
                setMobileMenuOpen(false);
                handleNavClick('contact', 300);
              }}
              className={`bg-white text-black w-full py-4 rounded-full text-sm font-semibold flex items-center justify-center gap-2 active:scale-95 transition-transform cursor-pointer ${
                activeSection === 'contact' ? 'nav-cta-contact-halo' : ''
              }`}
            >
              Get In Touch <ArrowUpRight className="w-4 h-4" />
            </button>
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
