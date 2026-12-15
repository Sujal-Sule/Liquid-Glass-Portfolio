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
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Check,
  Code2,
  Compass,
  Copy,
  FileDown,
  FileText,
  Github,
  Layers,
  Linkedin,
  Mail,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { gsap } from '../lib/gsapSetup';
import { forceMountSection } from '../lib/sectionPrewarm';
import { projects } from '../data/projects';
import { blogPosts } from '../data/blogPosts';
import { useCommandPalette } from '../context/CommandPaletteContext';
import { useCaseStudy } from '../context/CaseStudyContext';
import { useSound } from '../context/SoundContext';
import { useRouteTransition } from '../context/RouteTransitionContext';
import { usePerformance, type PerformanceMode } from '../context/PerformanceContext';
import AgentReplyText from './AgentReplyText';
import SujalAIGlyph from './SujalAIGlyph';
import {
  describeAgentAction,
  executeAgentActions,
  type ExecutedActionChip,
} from '../lib/executeAgentActions';
import type { PortfolioAgentReplyBody } from '../../api/_lib/portfolioAgent';
import type { SujalProjectSlug } from '../../api/_lib/sujalKnowledge';

const EMAIL = 'sujalsule31@gmail.com';
const LINKEDIN_URL = 'https://www.linkedin.com/in/sujal-sule/';
const GITHUB_URL = 'https://github.com/Sujal-Sule';
const RESUME_URL = import.meta.env.VITE_RESUME_URL || '/Sujal_Sule_Resume.pdf';

const LISTBOX_ID = 'command-palette-listbox';
const ASK_AI_OPTION_ID = 'ask-sujal-ai-live';

type CommandCategory =
  | 'Recruiter Fast-Track'
  | 'Navigate Sections'
  | 'Projects & Case Studies'
  | 'Writing'
  | 'Tools'
  | 'Studio Controls';

interface CommandItem {
  id: string;
  category: CommandCategory | 'Ask AI';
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
  'Writing',
  'Tools',
  'Studio Controls',
];

interface StarterChip {
  id: string;
  label: string;
  prompt?: string;
  kind: 'prompt' | 'jd_mode';
}

const AI_LOADING_PHASES = ['PARSING INTENT', 'ROUTING CONTEXT', 'DISPATCHING'] as const;

const AI_STARTER_CHIPS: StarterChip[] = [
  {
    id: 'summary',
    label: '30s recruiter summary',
    prompt: 'Give a crisp 30-second recruiter summary of Sujal Sule, key shipped projects, and availability.',
    kind: 'prompt',
  },
  {
    id: 'ai-projects',
    label: 'Show real-time AI projects',
    prompt: "Show Sujal's real-time AI and WebSocket projects and open the strongest one.",
    kind: 'prompt',
  },
  {
    id: 'github-live',
    label: 'Live GitHub activity',
    prompt: "Check Sujal's live GitHub repositories and recent commit activity.",
    kind: 'prompt',
  },
  {
    id: 'jd-match',
    label: 'Match a role / JD',
    kind: 'jd_mode',
  },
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
  const {
    isAmbientPlaying,
    toggleAmbient,
    isSfxEnabled,
    toggleSfx,
    playGlassClick,
    playDetentTick,
    playSuccessChime,
  } = useSound();
  const { navigateWithRipple } = useRouteTransition();
  const { tier, mode, isAuto, setManualTier } = usePerformance();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [shouldRender, setShouldRender] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const [aiMode, setAiMode] = useState<'default' | 'jd_match'>('default');
  const [aiStatus, setAiStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiReply, setAiReply] = useState('');
  const [aiUsedLiveGitHub, setAiUsedLiveGitHub] = useState(false);
  const [aiActionChips, setAiActionChips] = useState<ExecutedActionChip[]>([]);
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [aiError, setAiError] = useState('');
  const [loadingPhaseIndex, setLoadingPhaseIndex] = useState(0);

  const scrimRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const escapeBtnRef = useRef<HTMLButtonElement>(null);
  const rowRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const copyTimerRef = useRef<number | null>(null);
  const scrollJumpTimerRef = useRef<number | null>(null);
  const aiAbortRef = useRef<AbortController | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (aiStatus !== 'loading') {
      setLoadingPhaseIndex(0);
      return;
    }
    const timer = window.setInterval(() => {
      setLoadingPhaseIndex((prev) => (prev + 1) % AI_LOADING_PHASES.length);
    }, 620);
    return () => window.clearInterval(timer);
  }, [aiStatus]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      if (scrollJumpTimerRef.current !== null) window.clearTimeout(scrollJumpTimerRef.current);
      aiAbortRef.current?.abort();
    };
  }, []);

  const navigateSection = useCallback(
    (target: string, onArrival?: () => void, shouldClose = true) => {
      if (target === 'hackathons' || target === 'contact' || target === 'archives') {
        forceMountSection(target);
      }
      const needsClearStudy = Boolean(activeCaseStudy);
      if (needsClearStudy) {
        clearCaseStudy();
      }
      if (shouldClose) {
        closePalette({ restoreFocus: false });
      }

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

  const triggerResumeDownload = useCallback(
    (shouldClose = true) => {
      playGlassClick();
      if (shouldClose) closePalette();
      const link = document.createElement('a');
      link.href = RESUME_URL;
      link.download = 'Sujal_Sule_Resume.pdf';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      link.remove();
    },
    [closePalette, playGlassClick],
  );

  const triggerCopyEmail = useCallback(
    (shouldClose = true) => {
      const applyCopied = () => {
        setCopiedEmail(true);
        window.dispatchEvent(new CustomEvent('sujal:email-copied'));
        playSuccessChime();
        if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = window.setTimeout(() => {
          setCopiedEmail(false);
          if (shouldClose) closePalette();
        }, 1200);
      };

      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(EMAIL).then(applyCopied, applyCopied);
      } else {
        applyCopied();
      }
    },
    [closePalette, playSuccessChime],
  );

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

  const resetAiState = useCallback(() => {
    aiAbortRef.current?.abort();
    setAiStatus('idle');
    setAiPrompt('');
    setAiReply('');
    setAiUsedLiveGitHub(false);
    setAiActionChips([]);
    setAiSuggestions([]);
    setAiError('');
    setAiMode('default');
    requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
  }, []);

  const askSujalAi = useCallback(
    async (rawPrompt: string, explicitMode?: 'default' | 'jd_match') => {
      const prompt = rawPrompt.trim();
      if (!prompt) return;

      playGlassClick();
      aiAbortRef.current?.abort();

      const controller = new AbortController();
      aiAbortRef.current = controller;

      setAiPrompt(prompt);
      setAiStatus('loading');
      setAiError('');
      setAiActionChips([]);
      setAiSuggestions([]);
      setAiUsedLiveGitHub(false);

      try {
        const res = await fetch('/api/agent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            message: prompt,
            mode: explicitMode ?? aiMode,
          }),
        });

        const data = (await res.json()) as PortfolioAgentReplyBody & { error?: string };
        if (!res.ok) {
          throw new Error(data.error || 'Unable to process AI request.');
        }

        if (controller.signal.aborted) return;

        const actions = Array.isArray(data.actions) ? data.actions : [];
        const hasImmediateNavAction = actions.some(
          (a) =>
            a.type === 'open_project_case_study' ||
            a.type === 'navigate_to_section' ||
            a.type === 'switch_portfolio_mode' ||
            a.type === 'prefill_contact_form' ||
            a.type === 'download_resume',
        );

        const runClientHandlers = {
          navigateToSection: (domId: string, onArrival?: () => void) =>
            navigateSection(domId, onArrival, true),
          openProjectCaseStudy: (slug: SujalProjectSlug) => handleProjectSelect(slug),
          downloadResume: () => triggerResumeDownload(false),
          copyEmail: () => triggerCopyEmail(false),
          switchPortfolioMode: (target: 'sujal_os' | 'editorial') => {
            closePalette({ restoreFocus: false });
            navigateWithRipple(target === 'sujal_os' ? '/sujalOS-spatial-command-deck' : '/');
          },
          toggleSound: () => {
            void toggleAmbient();
          },
          setPerformanceTier: (nextMode: PerformanceMode) => setManualTier(nextMode),
          playSuccessChime,
        };

        if (actions.length > 0 && hasImmediateNavAction) {
          const primaryAction =
            actions.find(
              (a) =>
                a.type === 'open_project_case_study' ||
                a.type === 'switch_portfolio_mode' ||
                a.type === 'prefill_contact_form' ||
                a.type === 'navigate_to_section' ||
                a.type === 'download_resume',
            ) ?? actions[0];

          const toastLabel = describeAgentAction(primaryAction).replace(/^[↗◈⬇✓♪⚙]\s*/, '');

          setAiStatus('idle');
          setQuery('');
          setAiMode('default');
          closePalette({ restoreFocus: false });

          requestAnimationFrame(() => {
            executeAgentActions(actions, runClientHandlers);
            playSuccessChime();
            window.dispatchEvent(
              new CustomEvent('sujal:agent-toast', {
                detail: { message: toastLabel },
              }),
            );
          });
          return;
        }

        setAiReply(data.reply);
        setAiUsedLiveGitHub(Boolean(data.usedLiveGitHub));
        setAiSuggestions(Array.isArray(data.suggestions) ? data.suggestions.slice(0, 2) : []);
        setAiStatus('ready');
        playSuccessChime();

        if (actions.length > 0) {
          const chips = executeAgentActions(actions, runClientHandlers);
          setAiActionChips(chips);
        }
      } catch (err: unknown) {
        if ((err as { name?: string }).name === 'AbortError') return;
        setAiStatus('error');
        setAiError((err as Error).message || 'AI request failed. Please try again.');
      }
    },
    [
      aiMode,
      closePalette,
      handleProjectSelect,
      navigateSection,
      navigateWithRipple,
      playGlassClick,
      playSuccessChime,
      setManualTier,
      toggleAmbient,
      triggerCopyEmail,
      triggerResumeDownload,
    ],
  );

  const registry = useMemo<CommandItem[]>(() => {
    const fastTrack: CommandItem[] = [
      {
        id: 'view-resume',
        category: 'Recruiter Fast-Track',
        label: 'View Resume',
        subtitle: 'Scroll to Résumé showcase & live PDF viewer on /',
        badge: 'CV',
        keywords: ['resume', 'cv', 'view', 'interactive', 'curriculum vitae', 'biodata'],
        icon: <FileText className="w-4 h-4 text-[#99F6E4]" />,
        run: () => {
          playGlassClick();
          navigateSection('resume');
        },
      },
      {
        id: 'resume-pdf',
        category: 'Recruiter Fast-Track',
        label: 'Download Resume (PDF)',
        subtitle: 'Sujal_Sule_Resume.pdf — Full-Stack & AI Engineer',
        badge: 'PDF',
        keywords: ['resume', 'cv', 'pdf', 'download', 'hire', 'recruiter', 'biodata'],
        icon: <FileDown className="w-4 h-4" />,
        run: () => triggerResumeDownload(true),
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
        run: () => triggerCopyEmail(true),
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
        id: 'nav-resume',
        label: 'Resume',
        subtitle: 'CV snapshot, education, credentials & PDF download',
        target: 'resume',
        keywords: ['resume', 'cv', 'education', 'cgpa', 'credentials'],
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

    const writingItems: CommandItem[] = [
      {
        id: 'writing-index',
        category: 'Writing',
        label: 'Engineering Notes (/blog)',
        subtitle: 'Deep dives on Liquid Glass, WebGPU/TSL, Gemini Live & SEO',
        badge: 'BLOG',
        keywords: ['blog', 'writing', 'articles', 'journal', 'notes', 'posts'],
        icon: <BookOpen className="w-4 h-4 text-[#99F6E4]" />,
        run: () => {
          playGlassClick();
          closePalette({ restoreFocus: false });
          navigate('/blog');
        },
      },
      ...blogPosts.map((post) => ({
        id: `writing-${post.slug}`,
        category: 'Writing' as const,
        label: post.title,
        subtitle: `${post.category} · ${post.readTime}`,
        badge: 'READ',
        keywords: ['blog', 'article', 'read', post.category.toLowerCase(), ...post.tags],
        icon: <BookOpen className="w-4 h-4" />,
        run: () => {
          playGlassClick();
          closePalette({ restoreFocus: false });
          navigate(`/blog/${post.slug}`);
        },
      })),
    ];

    const toolItems: CommandItem[] = [
      {
        id: 'tool-liquid-glass-generator',
        category: 'Tools',
        label: 'Liquid Glass Generator',
        subtitle: 'Interactive optical CSS & SVG feDisplacementMap studio',
        badge: 'TOOL',
        keywords: ['glass', 'css', 'generator', 'svg', 'tool', 'liquid'],
        icon: <SlidersHorizontal className="w-4 h-4 text-[#99F6E4]" />,
        run: () => {
          playGlassClick();
          closePalette({ restoreFocus: false });
          navigate('/tools/liquid-glass-generator');
        },
      },
    ];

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
          closePalette({ restoreFocus: false });
          navigateWithRipple(isSpatialDeck ? '/' : '/sujalOS-spatial-command-deck');
        },
      },
      {
        id: 'toggle-ambient',
        category: 'Studio Controls',
        label: 'Toggle Ambient Soundtrack',
        subtitle: 'Obsidian generative background score / audio loop',
        badge: isAmbientPlaying ? 'ON' : 'OFF',
        isStatusActive: isAmbientPlaying,
        keywords: ['music', 'song', 'ambient', 'bg', 'bgm', 'soundtrack'],
        icon: isAmbientPlaying ? (
          <Volume2 className="w-4 h-4 text-[#99F6E4]" />
        ) : (
          <VolumeX className="w-4 h-4" />
        ),
        run: () => {
          void toggleAmbient();
        },
      },
      {
        id: 'toggle-sfx',
        category: 'Studio Controls',
        label: 'Toggle UI Micro-SFX',
        subtitle: 'Hover ticks, glass clicks, and confirmation chimes',
        badge: isSfxEnabled ? 'ON' : 'OFF',
        isStatusActive: isSfxEnabled,
        keywords: ['sfx', 'click', 'hover', 'effects', 'mute'],
        icon: isSfxEnabled ? (
          <Volume2 className="w-4 h-4 text-[#99F6E4]" />
        ) : (
          <VolumeX className="w-4 h-4" />
        ),
        run: () => {
          toggleSfx();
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

    return [...fastTrack, ...sections, ...projectItems, ...writingItems, ...toolItems, ...studioControls];
  }, [
    closePalette,
    copiedEmail,
    handleJumpContactForm,
    handleOpenExternal,
    handleProjectSelect,
    handleReplayIntro,
    isAuto,
    isAmbientPlaying,
    isSfxEnabled,
    mode,
    navigate,
    navigateSection,
    navigateWithRipple,
    pathname,
    playGlassClick,
    setManualTier,
    tier,
    toggleAmbient,
    toggleSfx,
    triggerCopyEmail,
    triggerResumeDownload,
  ]);

  const trimmedQuery = query.trim();

  const localMatches = useMemo(() => {
    if (!trimmedQuery) return registry;
    return registry
      .map((item) => ({ item, score: scoreCommand(item, trimmedQuery) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.item);
  }, [registry, trimmedQuery]);

  const askAiOption: CommandItem | null = useMemo(() => {
    if (!trimmedQuery) return null;
    return {
      id: ASK_AI_OPTION_ID,
      category: 'Ask AI',
      label: `Ask Sujal AI: "${trimmedQuery}"`,
      subtitle:
        aiMode === 'jd_match'
          ? 'Analyze role requirements against Sujal’s stack & projects'
          : 'Grounded Gemini answer · Live GitHub & instant site actions',
      badge: 'AI',
      isStatusActive: true,
      keywords: [],
      icon: <SujalAIGlyph size={15} className="text-[#99F6E4]" />,
      run: () => {
        void askSujalAi(trimmedQuery);
      },
    };
  }, [aiMode, askSujalAi, trimmedQuery]);

  const filteredItems = useMemo(() => {
    if (!trimmedQuery) return localMatches;
    if (aiMode === 'jd_match') {
      return askAiOption ? [askAiOption] : [];
    }
    if (!askAiOption) return localMatches;
    return localMatches.length === 0 ? [askAiOption] : [...localMatches, askAiOption];
  }, [aiMode, askAiOption, localMatches, trimmedQuery]);

  const groupedItems = useMemo(() => {
    if (trimmedQuery) {
      const groups: Array<{ category: string; items: CommandItem[] }> = [];
      if (localMatches.length > 0 && aiMode !== 'jd_match') {
        groups.push({ category: 'Matches', items: localMatches });
      }
      if (askAiOption) {
        groups.push({ category: 'Sujal AI Assistant', items: [askAiOption] });
      }
      return groups;
    }
    return CATEGORY_ORDER.map((category) => ({
      category,
      items: localMatches.filter((item) => item.category === category),
    })).filter((group) => group.items.length > 0);
  }, [aiMode, askAiOption, localMatches, trimmedQuery]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, aiMode]);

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
      setAiStatus('idle');
      setAiMode('default');
      setAiError('');
      setShouldRender(true);
    } else {
      aiAbortRef.current?.abort();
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

    if (aiStatus !== 'idle') {
      if (event.key === 'Enter' && document.activeElement === inputRef.current && trimmedQuery) {
        event.preventDefault();
        void askSujalAi(trimmedQuery);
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
  const inputPlaceholder =
    aiMode === 'jd_match'
      ? 'Paste role or stack (e.g., Next.js + FastAPI + AI)...'
      : 'Ask AI about Sujal, paste a role, or search commands...';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sujal AI & Recruiter Fast-Track Command Palette"
      data-command-palette={isOpen ? 'open' : 'closing'}
      onKeyDown={handleDialogKeyDown}
      className="fixed inset-0 z-[110] flex items-start justify-center pt-[10vh] sm:pt-[12vh] px-4"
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
        className="command-palette-panel relative z-10 w-[92vw] max-w-[650px] rounded-[24px] opacity-0 will-change-transform flex flex-col"
      >
        <div className="relative flex items-center gap-3 px-4 sm:px-5 py-3.5 border-b border-white/[0.08]">
          {aiMode === 'jd_match' || aiStatus === 'loading' ? (
            <SujalAIGlyph
              size={16}
              animated={aiStatus === 'loading'}
              className="text-[#99F6E4] shrink-0"
            />
          ) : (
            <Search className="w-4 h-4 text-white/45 shrink-0" />
          )}
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={true}
            aria-controls={LISTBOX_ID}
            aria-activedescendant={activeDescendantId}
            aria-autocomplete="list"
            aria-label="Ask Sujal AI or search commands"
            placeholder={inputPlaceholder}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (aiStatus !== 'idle') {
                setAiStatus('idle');
              }
            }}
            className="flex-1 bg-transparent text-sm sm:text-[15px] text-white placeholder-white/35 font-body focus:outline-none border-0 [color-scheme:dark]"
          />
          {aiStatus === 'idle' && (
            <span
              style={{ fontVariantNumeric: 'tabular-nums' }}
              className="hidden sm:inline text-[10px] font-mono text-white/40 uppercase tracking-[0.16em] shrink-0"
            >
              {filteredItems.length} {filteredItems.length === 1 ? 'result' : 'results'}
            </span>
          )}
          <button
            ref={escapeBtnRef}
            type="button"
            onClick={() => closePalette()}
            className="px-2 py-1 rounded-md border border-white/15 bg-white/[0.04] hover:bg-white/[0.09] text-[10px] font-mono tracking-[0.14em] text-white/70 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            ESC
          </button>

          {aiStatus === 'loading' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 inset-x-0 h-[1.5px] overflow-hidden"
            >
              <div
                className="sujal-scanner-beam h-full w-2/5"
                style={{
                  background:
                    'linear-gradient(90deg, transparent, rgba(255,255,255,0.75), #14B8A6, transparent)',
                }}
              />
            </div>
          )}
        </div>

        {!trimmedQuery && aiStatus === 'idle' && (
          <div className="px-3.5 sm:px-4 py-2.5 border-b border-white/[0.06] flex flex-wrap items-center gap-1.5">
            {AI_STARTER_CHIPS.map((chip) => {
              const isSelectedJd = chip.kind === 'jd_mode' && aiMode === 'jd_match';
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => {
                    playGlassClick();
                    if (chip.kind === 'jd_mode') {
                      setAiMode((prev) => (prev === 'jd_match' ? 'default' : 'jd_match'));
                      requestAnimationFrame(() =>
                        inputRef.current?.focus({ preventScroll: true }),
                      );
                    } else if (chip.prompt) {
                      setQuery(chip.prompt);
                      void askSujalAi(chip.prompt, 'default');
                    }
                  }}
                  className={`rounded-full px-3 py-1 text-[11px] font-body transition-all cursor-pointer border inline-flex items-center gap-1.5 ${
                    isSelectedJd
                      ? 'border-[#14B8A6]/50 bg-[#14B8A6]/15 text-[#99F6E4]'
                      : 'border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.08] hover:border-white/[0.2] text-white/80 hover:text-white'
                  }`}
                >
                  <SujalAIGlyph size={11} className="text-[#99F6E4]" />
                  <span>{chip.label}</span>
                </button>
              );
            })}
          </div>
        )}

        <div
          id={LISTBOX_ID}
          role="listbox"
          aria-label="Command actions and AI responses"
          data-lenis-prevent=""
          className="max-h-[54vh] overflow-y-auto overscroll-contain px-3 py-3 space-y-3"
        >
          {aiStatus === 'loading' ? (
            <div className="px-5 py-5 space-y-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <SujalAIGlyph size={18} animated className="text-[#99F6E4]" />
                  <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-white/75">
                    {AI_LOADING_PHASES[loadingPhaseIndex]}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.14em] text-white/35">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>GEMINI / LIVE</span>
                </div>
              </div>
              <div className="space-y-2">
                <div className="relative h-2 w-3/4 rounded-full bg-white/[0.04] overflow-hidden">
                  <div
                    className="sujal-scanner-beam h-full w-1/2"
                    style={{
                      background:
                        'linear-gradient(90deg, transparent, rgba(255,255,255,0.09), transparent)',
                    }}
                  />
                </div>
                <div className="relative h-2 w-1/2 rounded-full bg-white/[0.04] overflow-hidden">
                  <div
                    className="sujal-scanner-beam h-full w-1/2"
                    style={{
                      background:
                        'linear-gradient(90deg, transparent, rgba(20,184,166,0.12), transparent)',
                    }}
                  />
                </div>
              </div>
            </div>
          ) : aiStatus === 'error' ? (
            <div className="p-4 sm:p-5 rounded-2xl border border-red-400/25 bg-red-500/[0.05] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-red-300">
                  Sujal AI Notice
                </span>
                <button
                  type="button"
                  onClick={resetAiState}
                  className="text-[11px] font-mono uppercase tracking-[0.14em] text-white/60 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3 h-3" /> Back to Commands
                </button>
              </div>
              <p className="text-sm text-red-200/90 font-body">{aiError}</p>
            </div>
          ) : aiStatus === 'ready' ? (
            <div className="space-y-3.5 p-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#14B8A6]/35 bg-[#14B8A6]/10 px-2.5 py-0.5 text-[10px] font-mono uppercase tracking-[0.16em] text-[#99F6E4]">
                    <SujalAIGlyph size={11} className="text-[#99F6E4]" />
                    <span>Sujal AI</span>
                  </span>
                  {aiUsedLiveGitHub && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-400/10 px-2.5 py-0.5 text-[10px] font-mono uppercase tracking-[0.14em] text-emerald-300">
                      LIVE GITHUB
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={resetAiState}
                  className="text-[10.5px] font-mono uppercase tracking-[0.15em] text-white/55 hover:text-white inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <ArrowLeft className="w-3 h-3" /> Clear / Back to Commands
                </button>
              </div>

              <div className="rounded-2xl border border-white/[0.1] bg-white/[0.025] p-4 sm:p-5 space-y-3">
                <p className="text-[11px] font-mono text-white/40 truncate">
                  Q: {aiPrompt}
                </p>
                <AgentReplyText text={aiReply} />
              </div>

              {aiActionChips.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {aiActionChips.map((chip) => (
                    <span
                      key={chip.id}
                      className="inline-flex items-center rounded-full border border-[#14B8A6]/40 bg-[#14B8A6]/12 px-3 py-1 text-[11px] font-mono text-[#99F6E4]"
                    >
                      {chip.label}
                    </span>
                  ))}
                </div>
              )}

              {aiSuggestions.length > 0 && (
                <div className="pt-1 flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-white/35">
                    Follow up:
                  </span>
                  {aiSuggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => {
                        setQuery(suggestion);
                        void askSujalAi(suggestion, 'default');
                      }}
                      className="rounded-full border border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.08] px-3 py-1 text-[11px] font-body text-white/80 hover:text-white transition-colors cursor-pointer"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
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
            ↑↓ Navigate · ↵ Select / Ask AI · ESC Close
          </span>
          <span className="hidden sm:inline text-white/25">SUJAL AI // STUDIO</span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
