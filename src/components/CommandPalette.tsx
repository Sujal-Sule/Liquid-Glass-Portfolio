import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Check,
  Code2,
  Compass,
  Copy,
  FileDown,
  Github,
  Layers,
  Linkedin,
  Mail,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { gsap } from '../lib/gsapSetup';
import { projects } from '../data/projects';
import { useCommandPalette } from '../context/CommandPaletteContext';
import { useCaseStudy } from '../context/CaseStudyContext';
import { useSound } from '../context/SoundContext';
import { useRouteTransition } from '../context/RouteTransitionContext';
import { usePerformance, type PerformanceMode } from '../context/PerformanceContext';

const EMAIL = 'sujalsule31@gmail.com';
const LINKEDIN_URL = 'https://www.linkedin.com/in/sujal-sule/';
const GITHUB_URL = 'https://github.com/Sujal-Sule';
const RESUME_URL = import.meta.env.VITE_RESUME_URL || '/Sujal_Sule_Resume.pdf';

const LISTBOX_ID = 'command-palette-listbox';

type CommandCategory =
  | 'Recruiter Fast-Track'
  | 'Navigate Sections'
  | 'Projects & Case Studies'
  | 'Studio Controls';

interface CommandItem {
  id: string;
  category: CommandCategory;
  label: string;
  subtitle: string;
  badge: string;
  isSuccessBadge?: boolean;
  isStatusActive?: boolean;
  keywords: string[];
  icon: ReactNode;
  run: () => void;
}

const CATEGORY_ORDER: CommandCategory[] = [
  'Recruiter Fast-Track',
  'Navigate Sections',
  'Projects & Case Studies',
  'Studio Controls',
];

function scoreCommand(item: CommandItem, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;

  const label = item.label.toLowerCase();
  const subtitle = item.subtitle.toLowerCase();
  const keywords = item.keywords.join(' ').toLowerCase();
  const haystack = `${label} ${subtitle} ${keywords}`;

  if (label === q) return 1000;
  if (label.startsWith(q)) return 850;
  if (label.includes(` ${q}`)) return 760;
  if (label.includes(q)) return 680;
  if (item.keywords.some((kw) => kw.toLowerCase() === q)) return 640;
  if (item.keywords.some((kw) => kw.toLowerCase().startsWith(q))) return 560;
  if (subtitle.includes(q)) return 480;
  if (keywords.includes(q)) return 420;

  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length > 1 && tokens.every((t) => haystack.includes(t))) {
    return 360;
  }

  let qi = 0;
  for (let i = 0; i < haystack.length && qi < q.length; i++) {
    if (haystack[i] === q[qi]) qi++;
  }
  if (qi === q.length) {
    return 180 - Math.min(80, haystack.length * 0.15);
  }

  return 0;
}

export default function CommandPalette() {
  const { isOpen, closePalette } = useCommandPalette();
  const { openCaseStudy, clearCaseStudy, activeCaseStudy } = useCaseStudy();
  const { isSoundEnabled, toggleSound, playGlassClick, playDetentTick, playSuccessChime } =
    useSound();
  const { navigateWithRipple } = useRouteTransition();
  const { tier, mode, isAuto, setManualTier } = usePerformance();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [shouldRender, setShouldRender] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const scrimRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const escapeBtnRef = useRef<HTMLButtonElement>(null);
  const rowRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const copyTimerRef = useRef<number | null>(null);
  const scrollJumpTimerRef = useRef<number | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      if (scrollJumpTimerRef.current !== null) window.clearTimeout(scrollJumpTimerRef.current);
    };
  }, []);

  const navigateSection = useCallback(
    (target: string, onArrival?: () => void) => {
      const needsClearStudy = Boolean(activeCaseStudy);
      if (needsClearStudy) {
        clearCaseStudy();
      }
      closePalette({ restoreFocus: false });

      const dispatchJump = () => {
        window.dispatchEvent(
          new CustomEvent('sujal:nav-jump', {
            detail: { target, onArrival },
          }),
        );
      };

      if (pathname !== '/') {
        navigate('/');
        scrollJumpTimerRef.current = window.setTimeout(dispatchJump, 120);
      } else if (needsClearStudy) {
        scrollJumpTimerRef.current = window.setTimeout(dispatchJump, 80);
      } else {
        requestAnimationFrame(dispatchJump);
      }
    },
    [activeCaseStudy, clearCaseStudy, closePalette, navigate, pathname],
  );

  const handleResumeDownload = useCallback(() => {
    playGlassClick();
    closePalette();
    const link = document.createElement('a');
    link.href = RESUME_URL;
    link.download = 'Sujal_Sule_Resume.pdf';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }, [closePalette, playGlassClick]);

  const handleCopyEmail = useCallback(() => {
    const applyCopied = () => {
      setCopiedEmail(true);
      window.dispatchEvent(new CustomEvent('sujal:email-copied'));
      playSuccessChime();
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedEmail(false);
        closePalette();
      }, 1200);
    };

    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(EMAIL).then(applyCopied, applyCopied);
    } else {
      applyCopied();
    }
  }, [closePalette, playSuccessChime]);

  const handleOpenExternal = useCallback(
    (url: string) => {
      playGlassClick();
      closePalette();
      window.open(url, '_blank', 'noopener,noreferrer');
    },
    [closePalette, playGlassClick],
  );

  const handleJumpContactForm = useCallback(() => {
    playGlassClick();
    navigateSection('contact', () => {
      const nameInput = document.getElementById('contact-name') as HTMLInputElement | null;
      nameInput?.focus({ preventScroll: true });
    });
  }, [navigateSection, playGlassClick]);

  const handleProjectSelect = useCallback(
    (slug: string) => {
      playGlassClick();
      if (pathname !== '/') {
        closePalette({ restoreFocus: false });
        navigate(`/projects/${slug}`);
        return;
      }

      closePalette({ restoreFocus: false, keepScrollLocked: true });
      const candidateEl = document.querySelector<HTMLElement>(`[data-project-slug="${slug}"]`);
      const rect = candidateEl?.getBoundingClientRect();
      const sourceEl =
        candidateEl &&
        rect &&
        rect.width > 0 &&
        rect.height > 0 &&
        rect.bottom > 0 &&
        rect.top < window.innerHeight &&
        rect.right > 0 &&
        rect.left < window.innerWidth
          ? candidateEl
          : null;
      openCaseStudy(slug, { sourceEl });
    },
    [closePalette, navigate, openCaseStudy, pathname, playGlassClick],
  );

  const handleReplayIntro = useCallback(() => {
    playGlassClick();
    closePalette({ restoreFocus: false });
    window.location.assign('/?intro=1');
  }, [closePalette, playGlassClick]);

  const registry = useMemo<CommandItem[]>(() => {
    const fastTrack: CommandItem[] = [
      {
        id: 'resume-pdf',
        category: 'Recruiter Fast-Track',
        label: 'Download Resume (PDF)',
        subtitle: 'Sujal_Sule_Resume.pdf — Full-Stack & AI Engineer',
        badge: 'PDF',
        keywords: ['resume', 'cv', 'pdf', 'download', 'hire', 'recruiter', 'biodata'],
        icon: <FileDown className="w-4 h-4" />,
        run: handleResumeDownload,
      },
      {
        id: 'copy-email',
        category: 'Recruiter Fast-Track',
        label: `Copy Email (${EMAIL})`,
        subtitle: 'Copy direct contact address to clipboard',
        badge: copiedEmail ? 'COPIED ✓' : 'COPY',
        isSuccessBadge: copiedEmail,
        keywords: ['email', 'mail', 'gmail', 'contact', 'copy', 'sujalsule31'],
        icon: copiedEmail ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />,
        run: handleCopyEmail,
      },
      {
        id: 'open-linkedin',
        category: 'Recruiter Fast-Track',
        label: 'Open LinkedIn Profile',
        subtitle: 'linkedin.com/in/sujal-sule',
        badge: '↗',
        keywords: ['linkedin', 'social', 'profile', 'connect', 'experience'],
        icon: <Linkedin className="w-4 h-4" />,
        run: () => handleOpenExternal(LINKEDIN_URL),
      },
      {
        id: 'open-github',
        category: 'Recruiter Fast-Track',
        label: 'Open GitHub Profile',
        subtitle: 'github.com/Sujal-Sule',
        badge: '↗',
        keywords: ['github', 'repositories', 'code', 'open source', 'git'],
        icon: <Github className="w-4 h-4" />,
        run: () => handleOpenExternal(GITHUB_URL),
      },
      {
        id: 'jump-contact-form',
        category: 'Recruiter Fast-Track',
        label: 'Jump to Contact Form',
        subtitle: 'Scroll to Contact and focus Name field',
        badge: 'FORM',
        keywords: ['contact', 'message', 'hire', 'form', 'talk', 'interview'],
        icon: <Mail className="w-4 h-4" />,
        run: handleJumpContactForm,
      },
    ];

    const navSections: Array<{
      id: string;
      label: string;
      subtitle: string;
      target: string;
      keywords: string[];
    }> = [
      {
        id: 'nav-portfolio',
        label: 'Portfolio (Top)',
        subtitle: 'Return to Hero overview & primary CTAs',
        target: 'portfolio',
        keywords: ['hero', 'top', 'home', 'portfolio', 'start'],
      },
      {
        id: 'nav-expertise',
        label: 'Expertise',
        subtitle: 'Frontend Systems, Backend Architecture & AI',
        target: 'expertise',
        keywords: ['expertise', 'skills', 'frontend', 'backend', 'ai', 'portal'],
      },
      {
        id: 'nav-about',
        label: 'About',
        subtitle: 'Engineering philosophy & background',
        target: 'about',
        keywords: ['about', 'bio', 'background', 'story', 'developer'],
      },
      {
        id: 'nav-experience',
        label: 'Experience & Leadership',
        subtitle: 'Internships, technical leadership & credentials',
        target: 'experience',
        keywords: ['experience', 'leadership', 'internship', 'roles', 'career'],
      },
      {
        id: 'nav-stack',
        label: 'Tech Stack',
        subtitle: 'Languages, React, Next.js, Python, FastAPI & Cloud',
        target: 'stack',
        keywords: ['stack', 'tech', 'typescript', 'react', 'python', 'mongodb', 'threejs'],
      },
      {
        id: 'nav-projects',
        label: 'Featured Projects',
        subtitle: 'Flagship case studies & more builds',
        target: 'archives',
        keywords: ['projects', 'work', 'builds', 'archives', 'case study'],
      },
      {
        id: 'nav-hackathons',
        label: 'Hackathons',
        subtitle: 'Competitions, awards & rapid prototypes',
        target: 'hackathons',
        keywords: ['hackathons', 'awards', 'wins', 'competitions', 'prizes'],
      },
      {
        id: 'nav-contact',
        label: 'Contact',
        subtitle: 'Direct inquiries & availability',
        target: 'contact',
        keywords: ['contact', 'reach out', 'email', 'hire'],
      },
    ];

    const sections: CommandItem[] = navSections.map((sec) => ({
      id: sec.id,
      category: 'Navigate Sections',
      label: sec.label,
      subtitle: sec.subtitle,
      badge: 'JUMP',
      keywords: sec.keywords,
      icon: <Compass className="w-4 h-4" />,
      run: () => {
        playGlassClick();
        navigateSection(sec.target);
      },
    }));

    const projectItems: CommandItem[] = projects.map((proj) => ({
      id: `project-${proj.slug}`,
      category: 'Projects & Case Studies',
      label: proj.title,
      subtitle: `${proj.tagline} · ${proj.techStack.slice(0, 4).map((t) => t.name).join(' · ')}`,
      badge: proj.year,
      keywords: [
        proj.title,
        proj.slug,
        proj.year,
        ...proj.seoKeywords,
        ...proj.techStack.map((t) => t.name),
        proj.hackathon?.name ?? '',
        'webrtc',
        'case study',
      ].filter(Boolean),
      icon: <Code2 className="w-4 h-4" />,
      run: () => handleProjectSelect(proj.slug),
    }));

    const isSpatialDeck = pathname === '/sujalOS-spatial-command-deck';

    const studioControls: CommandItem[] = [
      {
        id: isSpatialDeck ? 'return-editorial' : 'launch-sujalos',
        category: 'Studio Controls',
        label: isSpatialDeck
          ? 'Return to Editorial Portfolio'
          : 'Launch SujalOS Spatial Deck',
        subtitle: isSpatialDeck
          ? 'Ripple transition back to editorial portfolio (/)'
          : 'TSL/WebGPU spatial command deck experience',
        badge: isSpatialDeck ? 'HOME' : 'OS',
        isStatusActive: !isSpatialDeck,
        keywords: isSpatialDeck
          ? ['editorial', 'portfolio', 'home', 'back', 'sujalos']
          : ['os', 'spatial', 'mode', 'deck', '3d', 'sujalos'],
        icon: <Layers className="w-4 h-4 text-[#99F6E4]" />,
        run: () => {
          navigateWithRipple(isSpatialDeck ? '/' : '/sujalOS-spatial-command-deck');
        },
      },
      {
        id: 'toggle-sound',
        category: 'Studio Controls',
        label: 'Toggle Studio Sound',
        subtitle: 'Procedural Web Audio micro-soundscape',
        badge: isSoundEnabled ? 'ON' : 'OFF',
        isStatusActive: isSoundEnabled,
        keywords: ['sound', 'audio', 'mute', 'unmute', 'sfx', 'volume'],
        icon: isSoundEnabled ? <Volume2 className="w-4 h-4 text-[#99F6E4]" /> : <VolumeX className="w-4 h-4" />,
        run: () => {
          void toggleSound();
        },
      },
      {
        id: 'cycle-perf-tier',
        category: 'Studio Controls',
        label: 'Cycle Graphics Quality',
        subtitle: 'Switch Auto / High / Medium / Low GPU tiering',
        badge: isAuto ? `AUTO · ${tier.toUpperCase()}` : tier.toUpperCase(),
        isStatusActive: tier !== 'low',
        keywords: ['fps', 'performance', 'graphics', 'quality', 'gpu', 'tier', 'webgl', 'high', 'medium', 'low', 'auto'],
        icon: <SlidersHorizontal className="w-4 h-4 text-[#99F6E4]" />,
        run: () => {
          playGlassClick();
          const order: PerformanceMode[] = ['auto', 'high', 'medium', 'low'];
          const nextMode = order[(order.indexOf(mode) + 1) % order.length];
          setManualTier(nextMode);
        },
      },
      {
        id: 'replay-intro',
        category: 'Studio Controls',
        label: 'Replay Intro Preloader',
        subtitle: 'Run the Liquid Glass aperture boot sequence',
        badge: 'REPLAY',
        keywords: ['intro', 'preloader', 'replay', 'boot', 'loader', 'animation'],
        icon: <RotateCcw className="w-4 h-4" />,
        run: handleReplayIntro,
      },
    ];

    return [...fastTrack, ...sections, ...projectItems, ...studioControls];
  }, [
    copiedEmail,
    handleCopyEmail,
    handleJumpContactForm,
    handleOpenExternal,
    handleProjectSelect,
    handleReplayIntro,
    handleResumeDownload,
    isAuto,
    isSoundEnabled,
    mode,
    navigateSection,
    navigateWithRipple,
    pathname,
    playGlassClick,
    setManualTier,
    tier,
    toggleSound,
  ]);

  const filteredItems = useMemo(() => {
    const q = query.trim();
    if (!q) return registry;
    return registry
      .map((item) => ({ item, score: scoreCommand(item, q) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.item);
  }, [registry, query]);

  const groupedItems = useMemo(() => {
    if (query.trim()) {
      return [{ category: 'Matches' as const, items: filteredItems }];
    }
    return CATEGORY_ORDER.map((category) => ({
      category,
      items: filteredItems.filter((item) => item.category === category),
    })).filter((group) => group.items.length > 0);
  }, [filteredItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (activeIndex >= filteredItems.length && filteredItems.length > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, filteredItems.length]);

  useEffect(() => {
    const active = filteredItems[activeIndex];
    if (!active) return;
    rowRefs.current.get(active.id)?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, filteredItems]);

  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true;
      setQuery('');
      setActiveIndex(0);
      setCopiedEmail(false);
      setShouldRender(true);
    }
  }, [isOpen]);

  useLayoutEffect(() => {
    if (!shouldRender) return;
    const scrim = scrimRef.current;
    const panel = panelRef.current;
    if (!scrim || !panel) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ctx = gsap.context(() => {
      if (isOpen) {
        if (reducedMotion) {
          gsap.set(scrim, { opacity: 1 });
          gsap.set(panel, { opacity: 1, scale: 1, y: 0 });
        } else {
          gsap.fromTo(
            scrim,
            { opacity: 0 },
            { opacity: 1, duration: 0.22, ease: 'power2.out', overwrite: 'auto' },
          );
          gsap.fromTo(
            panel,
            { opacity: 0, scale: 0.96, y: -10 },
            {
              opacity: 1,
              scale: 1,
              y: 0,
              duration: 0.24,
              ease: 'power3.out',
              force3D: true,
              overwrite: 'auto',
            },
          );
        }
        requestAnimationFrame(() => {
          inputRef.current?.focus({ preventScroll: true });
        });
      } else if (wasOpenRef.current) {
        if (reducedMotion) {
          wasOpenRef.current = false;
          setShouldRender(false);
          return;
        }
        gsap.to(scrim, {
          opacity: 0,
          duration: 0.16,
          ease: 'power2.in',
          overwrite: 'auto',
        });
        gsap.to(panel, {
          opacity: 0,
          scale: 0.96,
          y: -8,
          duration: 0.16,
          ease: 'power2.in',
          force3D: true,
          overwrite: 'auto',
          onComplete: () => {
            wasOpenRef.current = false;
            setShouldRender(false);
          },
        });
      }
    });

    return () => ctx.revert();
  }, [isOpen, shouldRender]);

  const handleDialogKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closePalette();
      return;
    }

    if (event.key === 'Tab') {
      const inputEl = inputRef.current;
      const escEl = escapeBtnRef.current;
      if (inputEl && escEl) {
        event.preventDefault();
        if (document.activeElement === inputEl) {
          escEl.focus();
        } else {
          inputEl.focus();
        }
      }
      return;
    }

    if (filteredItems.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filteredItems.length);
      playDetentTick();
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
      playDetentTick();
      return;
    }

    if (event.key === 'Home') {
      event.preventDefault();
      setActiveIndex(0);
      playDetentTick();
      return;
    }

    if (event.key === 'End') {
      event.preventDefault();
      setActiveIndex(filteredItems.length - 1);
      playDetentTick();
      return;
    }

    if (event.key === 'Enter' && document.activeElement === inputRef.current) {
      event.preventDefault();
      const chosen = filteredItems[activeIndex];
      chosen?.run();
    }
  };

  if (!shouldRender && !isOpen) return null;

  const activeItem = filteredItems[activeIndex];
  const activeDescendantId = activeItem ? `cmd-option-${activeItem.id}` : undefined;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Recruiter Fast-Track Command Palette"
      data-command-palette={isOpen ? 'open' : 'closing'}
      onKeyDown={handleDialogKeyDown}
      className="fixed inset-0 z-[110] flex items-start justify-center pt-[12vh] sm:pt-[14vh] px-4"
    >
      <div
        ref={scrimRef}
        aria-hidden="true"
        onClick={() => closePalette()}
        className="fixed inset-0 opacity-0"
        style={{
          background: 'rgba(5, 5, 7, 0.72)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
        }}
      />

      <div
        ref={panelRef}
        className="command-palette-panel relative z-10 w-[92vw] max-w-[620px] rounded-[24px] opacity-0 will-change-transform flex flex-col"
      >
        <div className="flex items-center gap-3 px-4 sm:px-5 py-3.5 border-b border-white/[0.08]">
          <Search className="w-4 h-4 text-white/45 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={true}
            aria-controls={LISTBOX_ID}
            aria-activedescendant={activeDescendantId}
            aria-autocomplete="list"
            aria-label="Search commands, projects, and recruiter actions"
            placeholder="Search resume, email, projects, or stack..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-transparent text-sm sm:text-[15px] text-white placeholder-white/35 font-body focus:outline-none border-0"
          />
          <span
            style={{ fontVariantNumeric: 'tabular-nums' }}
            className="text-[10px] font-mono text-white/40 uppercase tracking-[0.16em] shrink-0"
          >
            {filteredItems.length} {filteredItems.length === 1 ? 'result' : 'results'}
          </span>
          <button
            ref={escapeBtnRef}
            type="button"
            onClick={() => closePalette()}
            className="px-2 py-1 rounded-md border border-white/15 bg-white/[0.04] hover:bg-white/[0.09] text-[10px] font-mono tracking-[0.14em] text-white/70 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            ESC
          </button>
        </div>

        <div
          id={LISTBOX_ID}
          role="listbox"
          aria-label="Command actions"
          data-lenis-prevent=""
          className="max-h-[52vh] overflow-y-auto overscroll-contain px-2.5 py-2.5 space-y-3"
        >
          {filteredItems.length === 0 ? (
            <div className="py-12 px-4 text-center flex flex-col items-center gap-2">
              <Sparkles className="w-5 h-5 text-white/25" />
              <p className="text-sm text-white/60 font-body">
                No matching actions for &ldquo;{query}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="mt-1 text-xs font-mono uppercase tracking-[0.18em] text-[#99F6E4] hover:text-white transition-colors cursor-pointer"
              >
                Reset search
              </button>
            </div>
          ) : (
            groupedItems.map((group) => (
              <div key={group.category} className="space-y-1">
                <div className="px-3 pt-1 pb-0.5 text-[10px] font-mono uppercase tracking-[0.2em] text-white/35">
                  {group.category}
                </div>
                {group.items.map((item) => {
                  const flatIndex = filteredItems.findIndex((entry) => entry.id === item.id);
                  const isActive = flatIndex === activeIndex;

                  return (
                    <button
                      key={item.id}
                      id={`cmd-option-${item.id}`}
                      ref={(el) => {
                        if (el) rowRefs.current.set(item.id, el);
                        else rowRefs.current.delete(item.id);
                      }}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => setActiveIndex(flatIndex)}
                      onClick={() => item.run()}
                      className={`w-full text-left px-3 py-2.5 rounded-2xl flex items-center gap-3 transition-colors duration-150 cursor-pointer relative ${
                        isActive ? 'command-palette-active-row' : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border transition-colors ${
                          isActive
                            ? 'bg-white/[0.08] border-white/20 text-[#99F6E4]'
                            : 'bg-white/[0.03] border-white/[0.06] text-white/55'
                        }`}
                      >
                        {item.icon}
                      </span>

                      <span className="flex-1 min-w-0">
                        <span
                          className={`block text-sm font-body truncate ${
                            isActive ? 'text-white font-medium' : 'text-white/85'
                          }`}
                        >
                          {item.label}
                        </span>
                        <span className="block text-[11px] font-body text-white/40 truncate">
                          {item.subtitle}
                        </span>
                      </span>

                      <span
                        className={`px-2 py-0.5 rounded-full font-mono text-[10px] tracking-[0.14em] uppercase shrink-0 border flex items-center gap-1 ${
                          item.isSuccessBadge
                            ? 'border-emerald-400/40 bg-emerald-400/15 text-emerald-300'
                            : item.isStatusActive
                              ? 'border-[#14B8A6]/45 bg-[#14B8A6]/15 text-[#99F6E4]'
                              : isActive
                                ? 'border-white/20 bg-white/[0.08] text-white/90'
                                : 'border-white/[0.08] bg-white/[0.03] text-white/45'
                        }`}
                      >
                        {item.badge}
                        {item.badge === '↗' ? null : isActive && !item.isSuccessBadge && (
                          <ArrowUpRight className="w-2.5 h-2.5 opacity-70" />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className="px-4 sm:px-5 py-2.5 border-t border-white/[0.06] flex items-center justify-between text-[10px] font-mono tracking-[0.16em] uppercase text-white/35">
          <span style={{ fontVariantNumeric: 'tabular-nums' }}>
            ↑↓ Navigate · ↵ Select · ESC Close
          </span>
          <span className="hidden sm:inline text-white/25">SUJAL SULE // STUDIO</span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
