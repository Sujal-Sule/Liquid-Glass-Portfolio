import { Suspense, lazy, useEffect, useRef, useState, type MouseEvent } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Code2,
  Compass,
  Copy,
  FileDown,
  Github,
  Layers,
  Linkedin,
  Terminal,
} from 'lucide-react';
import { projects } from '../data/projects';
import LiquidGlass, { LiquidTiltSurface } from '../components/LiquidGlass';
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

export default function SujalOSPage() {
  useRouteSeo('/sujalOS-spatial-command-deck');
  const containerRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [canUse3D, setCanUse3D] = useState(false);
  const { navigateWithRipple } = useRouteTransition();
  const { openCaseStudy } = useCaseStudy();
  const { openPalette } = useCommandPalette();
  const { playSuccessChime } = useSound();
  const { tier } = usePerformance();

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
  }, []);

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
        <div className="fixed inset-0 z-0 opacity-65 pointer-events-none">
          <Suspense fallback={null}>
            <HeroObsidianCanvas containerRef={containerRef} isInView={true} />
          </Suspense>
        </div>
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1]"
        style={{
          background:
            'radial-gradient(circle at 50% 35%, transparent 20%, rgba(5, 5, 7, 0.88) 100%)',
        }}
      />

      <header className="relative z-40 px-6 sm:px-8 lg:px-16 pt-4 flex items-center justify-between">
        <LiquidGlass
          as="button"
          type="button"
          shape="pill"
          data-cursor="pointer"
          data-cursor-magnetic=""
          onClick={handleReturnToEditorial}
          className="h-12 px-4 sm:px-5 rounded-full flex items-center gap-2 text-xs sm:text-sm font-body text-white/90 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-[#99F6E4]" />
          <span>Editorial Portfolio</span>
        </LiquidGlass>

        <div className="flex items-center gap-2">
          <CommandTrigger />
          <SoundToggle />
        </div>
      </header>

      <main className="relative z-10 max-w-6xl mx-auto px-6 sm:px-8 pt-14 sm:pt-20 pb-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 sm:mb-14">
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

          <LiquidGlass
            as="button"
            type="button"
            shape="pill"
            data-cursor="pointer"
            onClick={openPalette}
            className="self-start md:self-auto rounded-full px-5 py-2.5 text-xs font-mono uppercase tracking-[0.16em] text-white/85 flex items-center gap-2 cursor-pointer"
          >
            <Terminal className="w-3.5 h-3.5 text-[#99F6E4]" /> Open ⌘K Launcher
          </LiquidGlass>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 mb-10">
          <LiquidTiltSurface maxTilt={2.5} className="lg:col-span-5">
            <LiquidGlass
              variant="strong"
              shape="rounded"
              className="rounded-3xl p-6 sm:p-7 h-full flex flex-col justify-between gap-6"
            >
              <div>
                <div className="flex items-center justify-between mb-5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/40">
                    // Operator Telemetry
                  </span>
                  <span className="inline-flex items-center gap-2 text-xs font-body text-emerald-300">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    Available for Hire
                  </span>
                </div>
                <h2 className="font-heading italic text-3xl text-white mb-2">Sujal Sule</h2>
                <p className="text-sm text-zinc-300 font-body font-light leading-relaxed prose-pretty">
                  Full-Stack &amp; AI Engineer crafting real-time React/TypeScript interfaces, FastAPI backends, and low-latency WebSocket architectures.
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <a
                  href={RESUME_URL}
                  download="Sujal_Sule_Resume.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-white text-black rounded-full px-4 py-2 text-xs font-semibold flex items-center gap-1.5 hover:scale-105 transition-transform"
                >
                  <FileDown className="w-3.5 h-3.5" /> Resume PDF
                </a>
                <LiquidGlass
                  as="button"
                  type="button"
                  shape="pill"
                  data-cursor="copy"
                  onClick={handleCopyEmail}
                  className="rounded-full px-4 py-2 text-xs font-body text-white/90 flex items-center gap-1.5 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-300">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-white/60" />
                      <span>{EMAIL}</span>
                    </>
                  )}
                </LiquidGlass>
                <LiquidGlass
                  as="a"
                  href="https://github.com/Sujal-Sule"
                  target="_blank"
                  rel="noopener noreferrer"
                  shape="circle"
                  aria-label="GitHub Profile"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-white/80 hover:text-white"
                >
                  <Github className="w-4 h-4" />
                </LiquidGlass>
                <LiquidGlass
                  as="a"
                  href="https://www.linkedin.com/in/sujal-sule/"
                  target="_blank"
                  rel="noopener noreferrer"
                  shape="circle"
                  aria-label="LinkedIn Profile"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-white/80 hover:text-white"
                >
                  <Linkedin className="w-4 h-4" />
                </LiquidGlass>
              </div>
            </LiquidGlass>
          </LiquidTiltSurface>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {projects.slice(0, 4).map((project) => (
              <LiquidTiltSurface key={project.id} maxTilt={3}>
                <LiquidGlass
                  as="button"
                  type="button"
                  shape="rounded"
                  data-cursor="view"
                  onClick={() => openCaseStudy(project.slug)}
                  className="w-full h-full rounded-3xl p-5 text-left flex flex-col justify-between gap-4 cursor-pointer group hover:bg-white/[0.03]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono tabular-nums text-[10px] uppercase tracking-[0.18em] text-white/40">
                      {project.id} · {project.year}
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-white/45 group-hover:text-[#99F6E4] transition-colors" />
                  </div>
                  <div>
                    <h3 className="font-heading italic text-2xl text-white mb-1">
                      {project.title}
                    </h3>
                    <p className="text-xs text-zinc-400 font-body font-light line-clamp-2">
                      {project.tagline}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {project.techStack.slice(0, 3).map((tech) => (
                      <span
                        key={tech.name}
                        className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-0.5 text-[10px] font-mono text-white/65"
                      >
                        {tech.name}
                      </span>
                    ))}
                  </div>
                </LiquidGlass>
              </LiquidTiltSurface>
            ))}
          </div>
        </div>

        <SujalOSAgentConsole />

        <LiquidGlass shape="rounded" interactive={false} className="rounded-3xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Code2 className="w-4 h-4 text-[#99F6E4]" />
              <span className="text-xs font-mono uppercase tracking-[0.18em] text-white/60">
                All Builds &amp; Case Studies ({projects.length})
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {projects.slice(4).map((project) => (
                <button
                  key={project.id}
                  type="button"
                  data-cursor="view"
                  onClick={() => openCaseStudy(project.slug)}
                  className="rounded-full border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] px-3.5 py-1.5 text-xs font-body text-white/85 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {project.title} <ArrowUpRight className="w-3 h-3 text-white/50" />
                </button>
              ))}
              <button
                type="button"
                data-cursor="pointer"
                onClick={handleReturnToEditorial}
                className="rounded-full border border-[#14B8A6]/35 bg-[#14B8A6]/10 hover:bg-[#14B8A6]/20 px-4 py-1.5 text-xs font-mono uppercase tracking-[0.14em] text-[#99F6E4] flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" /> Return to Portfolio
              </button>
            </div>
          </div>
        </LiquidGlass>
      </main>
    </div>
  );
}
