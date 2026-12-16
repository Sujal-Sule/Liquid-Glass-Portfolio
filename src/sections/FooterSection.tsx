import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import LiquidGlass from '../components/LiquidGlass';
import TelemetryScramble from '../components/TelemetryScramble';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import { useRouteTransition } from '../context/RouteTransitionContext';
import { useSound } from '../context/SoundContext';
import { useDeferredGsap } from '../hooks/useDeferredGsap';
import { usePostPaintReady } from '../hooks/usePostPaintReady';

const EMAIL = 'sujalsule31@gmail.com';

const navLinks = [
  { name: 'Portfolio', target: 'portfolio' },
  { name: 'Expertise', target: 'expertise' },
  { name: 'About', target: 'about' },
  { name: 'Experience', target: 'experience' },
  { name: 'Stack', target: 'stack' },
  { name: 'Projects', target: 'archives' },
  { name: 'Hackathons', target: 'hackathons' },
  { name: 'Resume', target: 'resume' },
  { name: 'Contact', target: 'contact' },
];

const socials = [
  { name: 'GitHub', href: 'https://github.com/Sujal-Sule' },
  { name: 'LinkedIn', href: 'https://www.linkedin.com/in/sujal-sule/' },
  { name: 'X / Twitter', href: 'https://x.com/SujalSule_31' },
];

function formatIstTime(date: Date) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
}

export default function FooterSection() {
  const footerRef = useRef<HTMLElement>(null);
  const wordmarkStageRef = useRef<HTMLDivElement>(null);

  const [copied, setCopied] = useState(false);
  const [istClock, setIstClock] = useState<string>('--:--:--');
  const [spotlightActive, setSpotlightActive] = useState(false);

  const { scrollToSection } = useSmoothScroll();
  const { navigateWithRipple } = useRouteTransition();
  const { playGlassClick, playSuccessChime } = useSound();

  useEffect(() => {
    const updateClock = () => setIstClock(formatIstTime(new Date()));
    updateClock();
    const timer = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const postPaintReady = usePostPaintReady(400);

  useDeferredGsap(
    postPaintReady,
    ({ gsap, scheduleScrollTriggerRefresh }) => {
      const footer = footerRef.current;
      const wordmarkEl = footer?.querySelector<HTMLElement>('[data-footer-wordmark]');
      if (!footer || !wordmarkEl) return;

      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          wordmarkEl,
          { y: 36, opacity: 0.4 },
          {
            y: 0,
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: footer,
              start: 'top bottom',
              end: 'bottom bottom',
              scrub: 0.8,
            },
          },
        );
        scheduleScrollTriggerRefresh();
      });

      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set(wordmarkEl, { y: 0, opacity: 1, clearProps: 'all' });
      });

      return () => mm.revert();
    },
    footerRef,
    [postPaintReady],
  );

  const handleCopy = () => {
    navigator.clipboard.writeText(EMAIL).then(() => {
      playSuccessChime();
      setCopied(true);
      window.dispatchEvent(new CustomEvent('sujal:email-copied'));
      window.setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleNavClick = (target: string) => {
    playGlassClick();
    window.dispatchEvent(new CustomEvent('sujal:nav-jump', { detail: { target } }));
    scrollToSection(target);
  };

  const handleWordmarkMove = (e: MouseEvent<HTMLDivElement>) => {
    const stage = wordmarkStageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const fx = `${((e.clientX - rect.left) / Math.max(rect.width, 1)) * 100}%`;
    const fy = `${((e.clientY - rect.top) / Math.max(rect.height, 1)) * 100}%`;
    stage.style.setProperty('--fx', fx);
    stage.style.setProperty('--fy', fy);
  };

  return (
    <footer
      ref={footerRef}
      className="relative border-t border-white/[0.08] overflow-x-clip bg-[#050507]/70"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 80% 45% at 50% 100%, rgba(255,255,255,0.03) 0%, transparent 72%)',
        }}
      />

      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 sm:px-8 md:px-12 xl:px-16 pt-10 sm:pt-14 pb-6 sm:pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr_auto] items-start lg:items-center gap-6 pb-8 sm:pb-10 border-b border-white/[0.08]">
          <div className="flex flex-wrap items-center gap-3">
            <LiquidGlass
              shape="pill"
              className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
              </span>
              <span className="text-[11px] font-body text-emerald-300 font-medium tracking-wide">
                Available for 2026/2027 Roles
              </span>
            </LiquidGlass>

            <span className="text-[11px] font-mono tabular-nums tracking-[0.16em] text-zinc-400 uppercase px-2.5 py-1 rounded-full border border-white/[0.08] bg-white/[0.02]">
              IST · {istClock}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row lg:justify-center flex-wrap items-start sm:items-center gap-x-5 gap-y-2.5">
            <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {navLinks.map((link) => (
                <button
                  key={link.target}
                  type="button"
                  onClick={() => handleNavClick(link.target)}
                  className="text-xs font-body text-white/55 hover:text-white transition-colors cursor-pointer min-h-[24px] py-1 inline-flex items-center"
                >
                  {link.name}
                </button>
              ))}
              <Link
                to="/blog"
                onClick={() => playGlassClick()}
                className="text-xs font-body text-white/70 hover:text-white transition-colors min-h-[24px] py-1 inline-flex items-center"
              >
                Writing
              </Link>
              <Link
                to="/tools/liquid-glass-generator"
                onClick={() => playGlassClick()}
                className="text-xs font-body text-white/70 hover:text-white transition-colors min-h-[24px] py-1 inline-flex items-center"
              >
                Tools
              </Link>
            </nav>

            <span aria-hidden="true" className="hidden sm:inline-block h-3 w-px bg-white/15" />

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {socials.map((s) => (
                <a
                  key={s.name}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-body text-white/55 hover:text-white transition-colors inline-flex items-center gap-1 min-h-[24px] py-1 group"
                >
                  {s.name}
                  <ArrowUpRight className="w-3 h-3 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </a>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <LiquidGlass
              as="button"
              type="button"
              shape="pill"
              data-cursor="pointer"
              onClick={(e: MouseEvent<HTMLButtonElement>) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = e.clientX || rect.left + rect.width / 2;
                const y = e.clientY || rect.top + rect.height / 2;
                navigateWithRipple('/sujalOS-spatial-command-deck', { x, y });
              }}
              className="rounded-full px-3.5 py-1.5 text-[11px] font-mono uppercase tracking-[0.16em] text-white/85 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>SujalOS</span>
              <span aria-hidden="true" className="text-[#99F6E4]">◈</span>
            </LiquidGlass>

            <LiquidGlass
              as="button"
              type="button"
              shape="pill"
              data-cursor="pointer"
              aria-label="Back to top"
              onClick={() => {
                playGlassClick();
                scrollToSection(0, { duration: 1.4 });
              }}
              className="rounded-full px-3.5 py-1.5 text-[11px] font-mono uppercase tracking-[0.16em] text-white/75 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Back to Top</span>
              <ArrowUp className="w-3 h-3" />
            </LiquidGlass>
          </div>
        </div>

        <div
          ref={wordmarkStageRef}
          onMouseEnter={(e) => {
            setSpotlightActive(true);
            handleWordmarkMove(e);
          }}
          onMouseMove={handleWordmarkMove}
          onMouseLeave={() => setSpotlightActive(false)}
          className="relative py-8 sm:py-12 md:py-16 overflow-y-visible select-none text-center"
        >
          <div data-footer-wordmark className="relative inline-block overflow-visible will-change-transform">
            <span
              className="block font-heading italic text-[clamp(4.5rem,15.5vw,15rem)] leading-[1.04] pt-[0.06em] pb-[0.22em] -my-[0.08em] tracking-[-0.04em] bg-gradient-to-b from-white via-zinc-200 to-zinc-600/75 bg-clip-text text-transparent px-4"
            >
              Sujal Sule
            </span>
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 block font-heading italic text-[clamp(4.5rem,15.5vw,15rem)] leading-[1.04] pt-[0.06em] pb-[0.22em] -my-[0.08em] tracking-[-0.04em] bg-clip-text text-transparent px-4 transition-opacity duration-300 ${
                spotlightActive ? 'opacity-100' : 'opacity-0'
              }`}
              style={{
                backgroundImage:
                  'radial-gradient(240px circle at var(--fx, 50%) var(--fy, 50%), rgba(255, 255, 255, 0.96) 0%, rgba(203, 213, 225, 0.36) 40%, transparent 72%)',
              }}
            >
              Sujal Sule
            </span>
          </div>
        </div>

        <div className="pt-5 sm:pt-6 border-t border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
          <TelemetryScramble
            as="p"
            text="© 2026 SUJAL SULE · INDORE, INDIA"
            className="text-[10.5px] font-mono text-white/35 tracking-[0.2em] uppercase tabular-nums"
          />

          <button
            type="button"
            data-cursor="copy"
            onClick={handleCopy}
            className="text-[11px] font-mono tracking-[0.14em] text-white/75 hover:text-white transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            <span>{EMAIL}</span>
            <span
              className={`text-[10px] uppercase tracking-[0.16em] inline-flex items-center gap-1 ${
                copied ? 'text-emerald-400' : 'text-white/40'
              }`}
            >
              {copied ? (
                <>
                  <CheckCircle2 className="w-3 h-3" /> Copied
                </>
              ) : (
                'Copy'
              )}
            </span>
          </button>

          <p className="text-[10.5px] font-mono text-white/30 tracking-[0.2em] uppercase">
            REACT · WEBGPU · GSAP · LENIS
          </p>
        </div>
      </div>
    </footer>
  );
}
