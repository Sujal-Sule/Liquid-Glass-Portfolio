import { Suspense, lazy, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Code2,
  Compass,
  Copy,
  ExternalLink,
  FileDown,
  Github,
  Layers,
  Linkedin,
  Terminal,
} from 'lucide-react';
import {
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
  GlassCard,
  GlassLens,
} from '@/components/liquid-glass';
import { projects } from '../data/projects';
import EditorialHeading from '../components/EditorialHeading';
import TelemetryScramble from '../components/TelemetryScramble';
import CommandTrigger from '../components/CommandTrigger';
import SoundToggle from '../components/SoundToggle';
import SujalOSAgentConsole from '../components/SujalOSAgentConsole';
import { useRouteTransition } from '../context/RouteTransitionContext';
import { useCaseStudy } from '../context/CaseStudyContext';
import { useCommandPalette } from '../context/CommandPaletteContext';
import { useSound } from '../context/SoundContext';
import { usePerformance } from '../context/PerformanceContext';
import { useRouteSeo } from '../hooks/useRouteSeo';

const HeroObsidianCanvas = lazy(() => import('../components/HeroObsidianCanvas'));

const EMAIL = 'sujalsule31@gmail.com';
const RESUME_URL = import.meta.env.VITE_RESUME_URL || '/Sujal_Sule_Resume.pdf';

type DeckFilter = 'all' | 'ai' | 'fullstack' | 'console';

const DECK_VIEWS: ReadonlyArray<{ value: DeckFilter; label: string }> = [
  { value: 'all', label: 'Overview' },
  { value: 'ai', label: 'AI Systems' },
  { value: 'fullstack', label: 'Full-Stack' },
  { value: 'console', label: 'Agent Deck' },
];

const AI_PROJECT_SLUGS = new Set(['skillswap', 'echobook', 'aarogya-ai']);

export default function SujalOSPage() {
  useRouteSeo('/sujalOS-spatial-command-deck');
  const containerRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [canUse3D, setCanUse3D] = useState(false);
  const [liveRefract, setLiveRefract] = useState(true);
  const [deckFilter, setDeckFilter] = useState<DeckFilter>('all');
  const [hoveredFilter, setHoveredFilter] = useState<DeckFilter | null>(null);
  const [spotlightSlug, setSpotlightSlug] = useState<string>(projects[0].slug);

  const { navigateWithRipple } = useRouteTransition();
  const { openCaseStudy } = useCaseStudy();
  const { openPalette } = useCommandPalette();
  const { playGlassClick, playSuccessChime } = useSound();
  const { tier } = usePerformance();

  const lensFilter = hoveredFilter ?? deckFilter;

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      const reduced = motionQuery.matches;
      setLiveRefract(!reduced);
      const hasGpu =
        'gpu' in navigator ||
        (() => {
          try {
            const c = document.createElement('canvas');
            return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
          } catch {
            return false;
          }
        })();
      setCanUse3D(!reduced && hasGpu);
    };

    sync();
    motionQuery.addEventListener('change', sync);
    return () => motionQuery.removeEventListener('change', sync);
  }, []);

  const filteredProjects = useMemo(() => {
    if (deckFilter === 'ai') {
      return projects.filter((p) => AI_PROJECT_SLUGS.has(p.slug));
    }
    if (deckFilter === 'fullstack') {
      return projects.filter((p) => !AI_PROJECT_SLUGS.has(p.slug));
    }
    return projects;
  }, [deckFilter]);

  const spotlightProject = useMemo(() => {
    return (
      filteredProjects.find((p) => p.slug === spotlightSlug) ??
      filteredProjects[0] ??
      projects[0]
    );
  }, [filteredProjects, spotlightSlug]);

  const handleFilterChange = (next: DeckFilter) => {
    playGlassClick();
    setDeckFilter(next);
    if (next === 'ai') {
      const firstAi = projects.find((p) => AI_PROJECT_SLUGS.has(p.slug));
      if (firstAi) setSpotlightSlug(firstAi.slug);
    } else if (next === 'fullstack') {
      const firstFullstack = projects.find((p) => !AI_PROJECT_SLUGS.has(p.slug));
      if (firstFullstack) setSpotlightSlug(firstFullstack.slug);
    }
  };

  const handleReturnToEditorial = (e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX || rect.left + rect.width / 2;
    const y = e.clientY || rect.top + rect.height / 2;
    navigateWithRipple('/', { x, y });
  };

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(EMAIL).then(() => {
      setCopied(true);
      window.dispatchEvent(new CustomEvent('sujal:email-copied'));
      window.dispatchEvent(
        new CustomEvent('sujal:agent-toast', {
          detail: { message: `Copied ${EMAIL}` },
        }),
      );
      playSuccessChime();
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div
      ref={containerRef}
      className="relative min-h-screen bg-[#050507] text-white overflow-x-clip selection:bg-white/20"
    >
      {canUse3D && tier !== 'low' && (
        <div className="fixed inset-0 z-0 opacity-35 pointer-events-none">
          <Suspense fallback={null}>
            <HeroObsidianCanvas containerRef={containerRef} isInView={true} />
          </Suspense>
        </div>
      )}

      <header className="relative z-40 px-6 sm:px-8 lg:px-16 pt-4 flex items-center justify-between gap-4">
        <GlassButtonGroup size="md" material="clear" aria-label="Spatial deck navigation controls">
          <GlassButtonGroupItem onClick={handleReturnToEditorial}>
            <ArrowLeft className="text-[#99F6E4]" />
            <span>Editorial Portfolio</span>
          </GlassButtonGroupItem>
          <GlassButtonGroupSeparator />
          <GlassButtonGroupItem onClick={openPalette} aria-label="Open command launcher">
            <Terminal className="text-[#99F6E4]" />
            <span className="hidden sm:inline">⌘K Launcher</span>
          </GlassButtonGroupItem>
        </GlassButtonGroup>

        <div className="flex items-center gap-2.5">
          <CommandTrigger />
          <SoundToggle />
        </div>
      </header>

      <main className="relative isolate z-10 max-w-6xl mx-auto px-6 sm:px-8 pt-12 sm:pt-16 pb-20">
        {/* DOM Optical Stage in same stacking context so WebGL2 GlassCards bend ribbons & grid lines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-10 -top-12 bottom-0 -z-10 overflow-hidden"
        >
          <div
            className="sujal-optical-ribbon-a absolute top-[56px] -inset-x-28 h-[390px]"
            style={{
              background:
                'linear-gradient(128deg, transparent 20%, rgba(6, 78, 59, 0.30) 42%, rgba(15, 118, 110, 0.24) 50%, rgba(30, 27, 75, 0.26) 58%, transparent 80%)',
            }}
          />

          <div
            className="sujal-optical-ribbon-b absolute top-[410px] -inset-x-28 h-[460px]"
            style={{
              background:
                'linear-gradient(232deg, transparent 18%, rgba(30, 27, 75, 0.34) 42%, rgba(30, 58, 138, 0.26) 50%, rgba(15, 118, 110, 0.22) 58%, transparent 82%)',
            }}
          />

          <div
            className="absolute top-[110px] left-[28%] h-[320px] w-[420px] rounded-full"
            style={{
              background:
                'radial-gradient(circle at 50% 50%, rgba(6, 78, 59, 0.20) 0%, rgba(30, 27, 75, 0.14) 50%, transparent 74%)',
            }}
          />

          <svg
            className="absolute inset-0 h-full w-full"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <defs>
              <pattern id="sujalos-optical-grid" width="48" height="48" patternUnits="userSpaceOnUse">
                <path
                  d="M 48 0 L 0 0 0 48"
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="1"
                />
                <path
                  d="M 0 -3.5 L 0 3.5 M -3.5 0 L 3.5 0"
                  fill="none"
                  stroke="rgba(153,246,228,0.16)"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#sujalos-optical-grid)" />
          </svg>

          <div className="absolute top-[12%] left-[2%] select-none font-heading italic text-[clamp(6.5rem,17vw,15rem)] leading-none tracking-[-0.04em] text-white/[0.025] whitespace-nowrap">
            sujalOS
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10 sm:mb-12">
          <div>
            <div className="mb-3 flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#14B8A6]/35 bg-[#14B8A6]/10 px-3 py-1 text-[10px] font-mono uppercase tracking-[0.2em] text-[#99F6E4]">
                <Layers className="w-3 h-3" /> Spatial Command Deck
              </span>
              <TelemetryScramble
                text="SUJAL_OS // v2.6"
                trigger="mount"
                className="section-eyebrow inline-block"
              />
            </div>
            <EditorialHeading
              as="h1"
              trigger="mount"
              className="font-heading italic text-white text-5xl sm:text-6xl md:text-7xl font-display-section"
            >
              SujalOS Command Deck
            </EditorialHeading>
          </div>

          <div
            role="tablist"
            aria-label="Filter SujalOS spatial modules"
            data-glass-host=""
            onMouseLeave={() => setHoveredFilter(null)}
            className="relative isolate self-start lg:self-auto inline-flex items-center gap-1 rounded-full bg-[#080A0F]/45 backdrop-blur-md border border-white/15 p-1 shadow-[0_12px_36px_rgba(0,0,0,0.5)]"
          >
            <GlassLens value={lensFilter} />
            {DECK_VIEWS.map((view) => {
              const isSelected = lensFilter === view.value;
              const isCurrent = deckFilter === view.value;
              return (
                <button
                  key={view.value}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-current={isCurrent ? 'page' : undefined}
                  onMouseEnter={() => setHoveredFilter(view.value)}
                  onFocus={() => setHoveredFilter(view.value)}
                  onBlur={() => setHoveredFilter(null)}
                  onClick={() => handleFilterChange(view.value)}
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
                      className="pointer-events-none absolute inset-0 rounded-full bg-[#1e222a] ring-1 ring-inset ring-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] [[data-glass-moving]_&]:opacity-0"
                    />
                  )}
                  <span className="relative z-20">{view.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {deckFilter !== 'console' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 mb-10 items-stretch">
            <div className="lg:col-span-5">
              <GlassCard
                material="clear"
                tint={0.32}
                blur={1.5}
                live={liveRefract}
                className="rounded-3xl p-6 sm:p-7 h-full flex flex-col justify-between gap-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-5">
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/75">
                      // Operator Telemetry
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-emerald-300">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
                      ACTIVE
                    </span>
                  </div>
                  <h2 className="font-heading italic text-3xl text-white mb-2">Sujal Sule</h2>
                  <p className="text-sm text-slate-200 font-body font-light leading-relaxed prose-pretty">
                    Full-Stack &amp; AI Engineer crafting real-time React/TypeScript interfaces, FastAPI backends, and low-latency WebSocket architectures.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <GlassButton
                    asChild
                    size="sm"
                    material="tinted"
                    icon={<FileDown />}
                    className="bg-white text-black font-semibold"
                  >
                    <a
                      href={RESUME_URL}
                      download="Sujal_Sule_Resume.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Resume PDF
                    </a>
                  </GlassButton>

                  <GlassButton
                    size="sm"
                    tint={0.28}
                    icon={copied ? <CheckCircle2 className="text-emerald-400" /> : <Copy />}
                    onClick={handleCopyEmail}
                    className="text-white"
                  >
                    {copied ? 'Copied!' : 'Copy Email'}
                  </GlassButton>

                  <GlassButtonGroup size="sm" material="clear" aria-label="Social profiles">
                    <GlassButtonGroupItem asChild>
                      <a
                        href="https://github.com/Sujal-Sule"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="GitHub Profile"
                        className="!px-2.5"
                      >
                        <Github />
                      </a>
                    </GlassButtonGroupItem>
                    <GlassButtonGroupSeparator />
                    <GlassButtonGroupItem asChild>
                      <a
                        href="https://www.linkedin.com/in/sujal-sule/"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="LinkedIn Profile"
                        className="!px-2.5"
                      >
                        <Linkedin />
                      </a>
                    </GlassButtonGroupItem>
                  </GlassButtonGroup>
                </div>
              </GlassCard>
            </div>

            <div className="lg:col-span-7 rounded-3xl border border-white/[0.1] p-4 sm:p-5 flex flex-col justify-between gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/75">
                  // Featured Project Spotlight ({filteredProjects.length})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {filteredProjects.map((project) => {
                    const active = project.slug === spotlightProject.slug;
                    return (
                      <button
                        key={project.id}
                        type="button"
                        data-cursor="pointer"
                        onClick={() => {
                          playGlassClick();
                          setSpotlightSlug(project.slug);
                        }}
                        className={`rounded-full px-3 py-1 text-[11px] font-mono border transition-colors cursor-pointer ${
                          active
                            ? 'bg-white/[0.16] border-white/35 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]'
                            : 'bg-white/[0.06] border-white/15 text-white/75 hover:text-white hover:bg-white/[0.12]'
                        }`}
                      >
                        {project.title}
                      </button>
                    );
                  })}
                </div>
              </div>

              <GlassCard
                material="clear"
                tint={0.32}
                blur={1.5}
                live={liveRefract}
                className="rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5 mb-2 flex-wrap">
                      <span className="font-mono tabular-nums text-[10px] uppercase tracking-[0.18em] text-white/75">
                        {spotlightProject.id} · {spotlightProject.year}
                        {spotlightProject.hackathon?.award ? ` · ${spotlightProject.hackathon.award}` : ''}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-emerald-300">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
                        LIVE
                      </span>
                    </div>
                    <h3 className="font-heading italic text-3xl sm:text-4xl text-white">
                      {spotlightProject.title}
                    </h3>
                  </div>

                  <GlassButton
                    size="sm"
                    material="tinted"
                    icon={<ArrowUpRight />}
                    onClick={() => openCaseStudy(spotlightProject.slug)}
                    className="bg-white text-black font-semibold shrink-0"
                  >
                    Inspect
                  </GlassButton>
                </div>

                <p className="text-sm text-slate-200 font-body font-light leading-relaxed prose-pretty">
                  {spotlightProject.tagline} — {spotlightProject.description}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.1]">
                  <div className="flex flex-wrap gap-1.5">
                    {spotlightProject.techStack.slice(0, 4).map((tech) => (
                      <span
                        key={tech.name}
                        className="rounded-full border border-white/[0.12] bg-white/[0.06] px-2.5 py-0.5 text-[10px] font-mono text-white/80"
                      >
                        {tech.name}
                      </span>
                    ))}
                  </div>

                  {spotlightProject.live && (
                    <a
                      href={spotlightProject.live}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-mono text-[#99F6E4] hover:text-white transition-colors"
                    >
                      <span>Live Deployment</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </GlassCard>
            </div>
          </div>
        )}

        <SujalOSAgentConsole />

        <div className="rounded-3xl bg-[#08090C]/90 border border-white/[0.08] p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Code2 className="w-4 h-4 text-[#99F6E4]" />
              <span className="text-xs font-mono uppercase tracking-[0.18em] text-white/65">
                All Builds &amp; Case Studies ({projects.length})
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {projects.map((project) => (
                <button
                  key={project.id}
                  type="button"
                  data-cursor="view"
                  onClick={() => openCaseStudy(project.slug)}
                  className="rounded-full border border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.08] px-3.5 py-1.5 text-xs font-body text-white/85 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {project.title} <ArrowUpRight className="w-3 h-3 text-white/50" />
                </button>
              ))}
              <GlassButton
                size="sm"
                tint={0.35}
                icon={<Compass className="text-[#99F6E4]" />}
                iconPosition="start"
                onClick={handleReturnToEditorial}
                className="text-white"
              >
                Return to Portfolio
              </GlassButton>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
