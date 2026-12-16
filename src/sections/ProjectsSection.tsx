import {
  Component,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';
import { Link } from 'react-router-dom';
import {
  gsap,
  ScrollTrigger,
  SplitText,
  useGSAP,
  scheduleChunkedWork,
  scheduleScrollTriggerRefresh,
} from '../lib/gsapSetup';
import { usePostPaintReady } from '../hooks/usePostPaintReady';
import { ArrowUpRight, Code2, Github, Globe } from 'lucide-react';
import LiquidGlass, { LiquidTiltSurface } from '../components/LiquidGlass';
import EditorialHeading from '../components/EditorialHeading';
import TelemetryScramble from '../components/TelemetryScramble';
import { useCaseStudy } from '../context/CaseStudyContext';
import { useSound } from '../context/SoundContext';
import { usePerformance } from '../context/PerformanceContext';
import { isSectionForceMounted, preloadProjectsOverlayChunk, subscribeForceMount } from '../lib/sectionPrewarm';
import type { ProjectTiltVector, ProjectWebGLMediaItem } from '../components/ProjectsWebGLOverlay';
import proj1Img from '../assets/images/skillswap.webp';
import proj2Img from '../assets/images/safepulse.webp';
import proj3Img from '../assets/images/echobook.webp';
import proj4Img from '../assets/images/safeflow.webp';
import origynImg from '../assets/images/origyn.webp';
import aarogyaImg from '../assets/images/aarogya-ai.webp';

const ProjectsWebGLOverlay = lazy(() => import('../components/ProjectsWebGLOverlay'));

class WebGLOverlayBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    if ('gpu' in navigator) return true;
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

const featuredProjects = [
  {
    id: 'PROJECT 01',
    indexLabel: '01',
    slug: 'skillswap',
    title: 'SkillSwap',
    year: '2026',
    description:
      'Real-time peer-to-peer skill exchange platform. Engineered WebSocket-based live workspace sync and Gemini AI matching to pair learners instantly.',
    highlight: "2nd Runner Up — Glitch the Grid '26",
    live: 'https://skillswap.sujalsule.in',
    github: 'https://github.com/Sujal-Sule/SkillSwap-Minor-Project',
    image: proj1Img,
    tech: ['React.js', 'TypeScript', 'FastAPI', 'MongoDB', 'WebSockets', 'Gemini AI'],
  },
  {
    id: 'PROJECT 02',
    indexLabel: '02',
    slug: 'safepulse',
    title: 'SafePulse',
    year: '2026',
    description:
      'Smart-city crowd monitoring and emergency response platform. Built Mapbox GL live density heatmaps and sub-second Firebase sensor streaming with automated threshold alerting.',
    highlight: "Finalist — Project Morpheus '26",
    live: 'https://safepulse.teamcodezilla.in',
    github: 'https://github.com/Sujal-Sule/SafePulse',
    image: proj2Img,
    tech: ['React.js', 'FastAPI', 'Mapbox GL', 'Firebase', 'Supabase'],
  },
  {
    id: 'PROJECT 03',
    indexLabel: '03',
    slug: 'echobook',
    title: 'EchoBook',
    year: '2026',
    description:
      'Multimodal storytelling platform for real-time voice and text interaction. Built multi-turn conversation state management over WebSockets and the Gemini Live API.',
    highlight: "Google Cloud Gemini Live Agent Challenge '26",
    live: 'https://echobook.sujalsule.in',
    github: 'https://github.com/Sujal-Sule/EchoBook',
    image: proj3Img,
    tech: ['Next.js', 'TypeScript', 'FastAPI', 'WebSockets', 'Gemini Live API'],
  },
  {
    id: 'PROJECT 04',
    indexLabel: '04',
    slug: 'safeflow',
    title: 'SafeFlow',
    year: '2025',
    description:
      'Urban traffic and crowd flow analytics dashboard. Built Leaflet spatial flow-vector layers and FastAPI time-series congestion prediction for live rerouting.',
    live: 'https://safeflow.teamcodezilla.in',
    github: 'https://github.com/Sujal-Sule/Team_CodeZilla_SafeFlow_INNOTHON2.0',
    image: proj4Img,
    tech: ['React.js', 'TypeScript', 'FastAPI', 'Leaflet'],
  },
];

const compactProjects = [
  {
    id: 'PROJECT 05',
    slug: 'origyn',
    title: 'Origyn',
    year: '2026',
    tagline: 'Blockchain supply chain traceability with WebSocket IoT telemetry and React + Expo clients.',
    github: 'https://github.com/Sujal-Sule/Origyn',
    tech: ['React.js', 'FastAPI', 'Web3', 'Mapbox'],
    image: origynImg,
  },
  {
    id: 'PROJECT 06',
    slug: 'aarogya-ai',
    title: 'AAROGYA AI',
    year: '2025',
    tagline: 'Preventive health platform with TensorFlow pose correction, medical RAG, and fall detection.',
    github: 'https://github.com/Sujal-Sule/Team_CodeZilla_AAROGYA.AI',
    tech: ['React.js', 'FastAPI', 'TensorFlow', 'Gemini AI'],
    image: aarogyaImg,
  },
];

const webglMediaItems: ProjectWebGLMediaItem[] = featuredProjects.map((project) => ({
  id: project.id,
  src: project.image,
}));

export default function ProjectsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const pinStageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const progressFillRef = useRef<HTMLDivElement>(null);
  const mediaSlotsRef = useRef<Map<string, HTMLElement>>(new Map());
  const mobileMediaSlotsRef = useRef<Map<string, HTMLElement>>(new Map());
  const compactMediaSlotsRef = useRef<Map<string, HTMLElement>>(new Map());
  const tiltVectorsRef = useRef<Map<string, ProjectTiltVector>>(new Map());
  const { activeCaseStudyId, openCaseStudy } = useCaseStudy();
  const { playDetentTick } = useSound();
  const { tier, isEvaluated } = usePerformance();
  const [activeSlide, setActiveSlide] = useState(0);
  const prevSlideRef = useRef(0);

  useEffect(() => {
    if (prevSlideRef.current !== activeSlide) {
      prevSlideRef.current = activeSlide;
      playDetentTick();
    }
  }, [activeSlide, playDetentTick]);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(min-width: 1024px)').matches
      : false,
  );
  const [hasWebGL] = useState(() => detectWebGLSupport());
  const [webglFailed, setWebglFailed] = useState(false);
  const [shouldLoadOverlay, setShouldLoadOverlay] = useState(() =>
    isSectionForceMounted('archives'),
  );
  const [isStageInView, setIsStageInView] = useState(false);
  const [webglReady, setWebglReady] = useState(false);
  const postPaintReady = usePostPaintReady(310);

  const registerProjectMedia = useCallback((id: string, el: HTMLElement | null) => {
    if (el) {
      mediaSlotsRef.current.set(id, el);
    } else {
      mediaSlotsRef.current.delete(id);
    }
  }, []);

  const handleCaseStudyClick = useCallback(
    (
      e: ReactMouseEvent<HTMLElement>,
      slug: string,
      sourceEl: HTMLElement | null,
    ) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      if (openCaseStudy(slug, { sourceEl, triggerEl: e.currentTarget })) {
        e.preventDefault();
      }
    },
    [openCaseStudy],
  );

  const handleWebGLReady = useCallback(() => {
    setWebglReady(true);
  }, []);

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const desktopQuery = window.matchMedia('(min-width: 1024px)');
    const handleMotionChange = () => setPrefersReducedMotion(motionQuery.matches);
    const handleDesktopChange = () => {
      setIsDesktop(desktopQuery.matches);
      if (!desktopQuery.matches) {
        setWebglReady(false);
      }
    };
    handleMotionChange();
    handleDesktopChange();
    motionQuery.addEventListener('change', handleMotionChange);
    desktopQuery.addEventListener('change', handleDesktopChange);
    return () => {
      motionQuery.removeEventListener('change', handleMotionChange);
      desktopQuery.removeEventListener('change', handleDesktopChange);
    };
  }, []);

  const canUseWebGLOverlay =
    isEvaluated && tier !== 'low' && isDesktop && !prefersReducedMotion && hasWebGL && !webglFailed;

  useEffect(() => {
    if (!canUseWebGLOverlay) {
      setWebglReady(false);
      setShouldLoadOverlay(false);
    }
  }, [canUseWebGLOverlay]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || !canUseWebGLOverlay) return;

    const unsubscribe = subscribeForceMount('archives', () => {
      void preloadProjectsOverlayChunk();
      setShouldLoadOverlay(true);
    });

    const preloadObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          void preloadProjectsOverlayChunk();
          setShouldLoadOverlay(true);
          preloadObserver.disconnect();
        }
      },
      { rootMargin: '200px 0px' },
    );

    const viewObserver = new IntersectionObserver(
      ([entry]) => {
        setIsStageInView(entry.isIntersecting);
      },
      { rootMargin: '200px', threshold: 0 },
    );

    preloadObserver.observe(el);
    viewObserver.observe(el);

    return () => {
      unsubscribe();
      preloadObserver.disconnect();
      viewObserver.disconnect();
    };
  }, [canUseWebGLOverlay]);

  useGSAP(
    () => {
      if (!postPaintReady) return;
      const section = sectionRef.current;
      if (!section) return;

      const verticalCards = gsap.utils.toArray<HTMLElement>('[data-vertical-project-card]', section);
      const moreCards = gsap.utils.toArray<HTMLElement>('[data-more-build-card]', section);
      const mm = gsap.matchMedia();

      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        const stage = pinStageRef.current;
        const track = trackRef.current;
        if (!stage || !track) return;

        const panels = gsap.utils.toArray<HTMLElement>('[data-horizontal-panel]', track);
        const getScrollDistance = () => Math.max(0, track.scrollWidth - window.innerWidth);

        const horizontalTween = gsap.to(track, {
          x: () => -getScrollDistance(),
          ease: 'none',
          scrollTrigger: {
            id: 'projects-horizontal',
            trigger: stage,
            pin: true,
            scrub: 0.8,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            start: 'top top',
            end: () => `+=${getScrollDistance()}`,
            onUpdate: (self) => {
              if (progressFillRef.current) {
                progressFillRef.current.style.transform = `scaleX(${self.progress})`;
              }
              const nextSlide = Math.min(
                featuredProjects.length - 1,
                Math.max(0, Math.round(self.progress * (featuredProjects.length - 1))),
              );
              setActiveSlide((prev) => (prev !== nextSlide ? nextSlide : prev));
            },
          },
        });

        let cancelled = false;

        const panelNodes = panels.map((panel, index) => {
          const project = featuredProjects[index];
          const indexEl = panel.querySelector<HTMLElement>('[data-slide-index]');
          const measuredWidth = indexEl && project ? indexEl.getBoundingClientRect().width : 0;
          return {
            panel,
            index,
            project,
            titleEl: panel.querySelector<HTMLElement>('[data-slide-title]'),
            indexEl,
            measuredWidth,
            revealEls: gsap.utils.toArray<HTMLElement>('[data-slide-reveal]', panel),
            parallaxImg: panel.querySelector<HTMLElement>('[data-project-parallax-img]'),
          };
        });

        panelNodes.forEach(({ panel, index, project, titleEl, indexEl, measuredWidth, revealEls, parallaxImg }) => {
          if (indexEl && project) {
            const targetIndexText = `${project.indexLabel} / ${project.year}`;
            if (measuredWidth > 0) indexEl.style.minWidth = `${Math.ceil(measuredWidth)}px`;

            gsap.to(indexEl, {
              duration: 0.65,
              ease: 'none',
              scrambleText: {
                text: targetIndexText,
                chars: '0123456789/—_ABCDEFGHIJKLMNOPQRSTUVWXYZ',
                revealDelay: 0.08,
                speed: 0.7,
              },
              scrollTrigger:
                index === 0
                  ? {
                      trigger: stage,
                      start: 'top 65%',
                      once: true,
                    }
                  : {
                      trigger: panel,
                      containerAnimation: horizontalTween,
                      start: 'left 72%',
                      toggleActions: 'play none none reverse',
                    },
            });
          }

          if (titleEl) {
            const initPanelTitleSplit = () => {
              if (cancelled) return;
              SplitText.create(titleEl, {
                type: 'lines',
                mask: 'lines',
                autoSplit: true,
                aria: 'auto',
                onSplit: (self) => {
                  self.masks.forEach((m) => m.classList.add('editorial-line-mask'));
                  gsap.set(titleEl, { autoAlpha: 1 });
                  return gsap.from(self.lines, {
                    yPercent: 112,
                    rotateZ: 0.8,
                    duration: 0.95,
                    stagger: 0.085,
                    ease: 'power4.out',
                    force3D: true,
                    clearProps: 'transform',
                    scrollTrigger:
                      index === 0
                        ? {
                            trigger: stage,
                            start: 'top 65%',
                            once: true,
                          }
                        : {
                            trigger: panel,
                            containerAnimation: horizontalTween,
                            start: 'left 72%',
                            toggleActions: 'play none none reverse',
                          },
                  });
                },
              });
            };

            const queuePanelTitleSplit = () => {
              scheduleChunkedWork(initPanelTitleSplit, () => cancelled);
            };

            if (document.fonts?.ready) {
              document.fonts.ready.then(queuePanelTitleSplit);
            } else {
              queuePanelTitleSplit();
            }
          }

          if (index === 0) {
            if (revealEls.length > 0) gsap.set(revealEls, { y: 0, opacity: 1 });
          } else {
            if (revealEls.length > 0) gsap.set(revealEls, { y: 24, opacity: 0 });

            const slideTl = gsap.timeline({
              scrollTrigger: {
                trigger: panel,
                containerAnimation: horizontalTween,
                start: 'left 72%',
                toggleActions: 'play none none reverse',
              },
            });

            if (revealEls.length > 0) {
              slideTl.to(
                revealEls,
                {
                  y: 0,
                  opacity: 1,
                  stagger: 0.06,
                  duration: 0.7,
                  ease: 'power3.out',
                },
                0.08,
              );
            }
          }

          if (parallaxImg) {
            gsap.fromTo(
              parallaxImg,
              { xPercent: -6, scale: 1.08 },
              {
                xPercent: 6,
                scale: 1.02,
                ease: 'none',
                scrollTrigger: {
                  trigger: panel,
                  containerAnimation: horizontalTween,
                  start: index === 0 ? 'left left' : 'left right',
                  end: 'right left',
                  scrub: true,
                },
              },
            );
          }
        });

        moreCards.forEach((card, index) => {
          const fromY = index === 0 ? 24 : 56;
          const toY = index === 0 ? -24 : -16;
          gsap.fromTo(
            card,
            { y: fromY, force3D: true },
            {
              y: toY,
              ease: 'none',
              force3D: true,
              scrollTrigger: {
                trigger: card,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.75,
                invalidateOnRefresh: true,
              },
            },
          );
        });

        scheduleScrollTriggerRefresh();
        return () => {
          cancelled = true;
        };
      });

      mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
        verticalCards.forEach((card) => {
          gsap.fromTo(
            card,
            { y: 32, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.65,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: card,
                start: 'top 86%',
                once: true,
              },
            },
          );
        });

        moreCards.forEach((card) => {
          gsap.fromTo(
            card,
            { y: 24, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.55,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: card,
                start: 'top 88%',
                once: true,
              },
            },
          );
        });
      });

      mm.add('(prefers-reduced-motion: reduce)', () => {
        const titles = gsap.utils.toArray<HTMLElement>('[data-slide-title]', section);
        gsap.set([...verticalCards, ...moreCards, ...titles], { autoAlpha: 1, clearProps: 'all' });
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [prefersReducedMotion, postPaintReady] },
  );

  const showHorizontalStage = !prefersReducedMotion;
  const hideDomImages = canUseWebGLOverlay && webglReady;

  return (
    <section id="archives" ref={sectionRef} aria-label="Featured Projects" className="relative">
      {showHorizontalStage && (
        <div
          ref={pinStageRef}
          data-projects-pin-stage=""
          className="hidden lg:block relative h-screen w-full overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 bg-[#050507]/85"
            style={{
              WebkitMaskImage:
                'linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)',
              maskImage:
                'linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)',
            }}
          />
          {canUseWebGLOverlay && shouldLoadOverlay && (
            <WebGLOverlayBoundary
              onError={() => {
                setWebglFailed(true);
                setWebglReady(false);
              }}
            >
              <Suspense fallback={null}>
                <ProjectsWebGLOverlay
                  stageRef={pinStageRef}
                  slotsRef={mediaSlotsRef}
                  tiltVectorsRef={tiltVectorsRef}
                  hiddenProjectId={activeCaseStudyId}
                  items={webglMediaItems}
                  isInView={isStageInView}
                  onReady={handleWebGLReady}
                />
              </Suspense>
            </WebGLOverlayBoundary>
          )}

          <div
            ref={trackRef}
            style={{ display: 'flex', flexWrap: 'nowrap', width: 'max-content' }}
            className="relative z-10 h-full"
          >
            {featuredProjects.map((project, index) => (
              <article
                key={project.id}
                data-horizontal-panel
                aria-label={`Project: ${project.title}`}
                className="w-screen h-screen flex-shrink-0 flex items-center justify-center px-10 xl:px-16 pt-24 pb-24"
              >
                <div className="w-full max-w-7xl mx-auto grid grid-cols-12 gap-8 xl:gap-14 items-center">
                  <div className="col-span-7 relative group">
                    <LiquidTiltSurface
                      disableTransform
                      onTiltUpdate={(nx, ny, active) => {
                        tiltVectorsRef.current.set(project.id, { nx, ny, active });
                      }}
                    >
                      <Link
                        to={`/projects/${project.slug}`}
                        data-cursor="view"
                        onClick={(e) =>
                          handleCaseStudyClick(
                            e,
                            project.slug,
                            mediaSlotsRef.current.get(project.id) ?? null,
                          )
                        }
                        className="block"
                      >
                        <LiquidGlass
                          refraction="none"
                          shape="rounded"
                          className={`rounded-[1.75rem] p-2.5 xl:p-3 overflow-hidden transition-colors duration-200 ${
                            hideDomImages && activeCaseStudyId !== project.id
                              ? 'liquid-glass-passthrough'
                              : ''
                          }`}
                        >
                          <div
                            ref={(el) => registerProjectMedia(project.id, el)}
                            data-project-slug={project.slug}
                            className={`aspect-[16/10] w-full relative overflow-hidden rounded-[1.25rem] ${
                              hideDomImages && activeCaseStudyId !== project.id
                                ? 'bg-transparent'
                                : 'bg-[#050507]'
                            }`}
                          >
                            <img
                              data-project-parallax-img
                              src={project.image}
                              alt={project.title}
                              width={1600}
                              height={800}
                              loading="lazy"
                              decoding="async"
                              style={{
                                opacity: hideDomImages || activeCaseStudyId === project.id ? 0 : 1,
                                transition: 'opacity 220ms ease',
                              }}
                              className="absolute inset-[-7%] w-[114%] h-[114%] object-cover will-change-transform"
                            />
                            <div
                              style={{
                                opacity: hideDomImages || activeCaseStudyId === project.id ? 0 : 1,
                              }}
                              className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent group-hover:from-black/35 transition-colors duration-500"
                            />
                          </div>
                        </LiquidGlass>
                      </Link>
                    </LiquidTiltSurface>
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-20">
                      <LiquidGlass shape="circle" className="w-16 h-16 rounded-full flex items-center justify-center">
                        <ArrowUpRight className="text-white w-6 h-6" />
                      </LiquidGlass>
                    </div>
                  </div>

                  <div className="col-span-5 flex flex-col justify-center">
                    <div data-slide-reveal className="flex flex-wrap items-center gap-3 mb-4 will-change-transform">
                      {index === 0 && (
                        <span className="section-eyebrow mr-1">
                          // ARCHIVES
                        </span>
                      )}
                      <span
                        data-slide-index
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                        className="liquid-glass rounded-full px-3.5 py-1 text-[11px] font-mono tabular-nums uppercase tracking-[0.18em] text-white/80 inline-block"
                      >
                        {project.indexLabel} / {project.year}
                      </span>
                      {project.highlight && (
                        <span className="text-xs font-body italic text-[#A1A1AA]">
                          {project.highlight}
                        </span>
                      )}
                    </div>

                    <div className="mb-5">
                      <h3
                        data-slide-title
                        style={prefersReducedMotion ? undefined : { visibility: 'hidden' }}
                        className="font-heading italic text-white text-5xl xl:text-[4.5rem] font-display-section"
                      >
                        {project.title}
                      </h3>
                    </div>

                    <p
                      data-slide-reveal
                      className="text-sm xl:text-base text-zinc-300 font-body font-light leading-relaxed max-w-[54ch] prose-pretty mb-6 will-change-transform"
                    >
                      {project.description}
                    </p>

                    <div data-slide-reveal className="flex flex-wrap gap-2 mb-8 will-change-transform">
                      {project.tech.map((t) => (
                        <span
                          key={t}
                          className="liquid-glass rounded-full px-3 py-1 text-[11px] text-white/80 font-body whitespace-nowrap"
                        >
                          {t}
                        </span>
                      ))}
                    </div>

                    <div data-slide-reveal className="flex flex-wrap items-center gap-3 will-change-transform">
                      {project.live && (
                        <LiquidTiltSurface maxTilt={2.5}>
                          <LiquidGlass
                            as="a"
                            href={project.live}
                            target="_blank"
                            rel="noopener noreferrer"
                            shape="pill"
                            refraction="none"
                            className="rounded-full px-4 py-2.5 text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer"
                          >
                            <Globe className="w-3.5 h-3.5" /> Live Demo <ArrowUpRight className="w-3.5 h-3.5" />
                          </LiquidGlass>
                        </LiquidTiltSurface>
                      )}
                      <LiquidTiltSurface maxTilt={2.5}>
                        <LiquidGlass
                          as="a"
                          href={project.github}
                          target="_blank"
                          rel="noopener noreferrer"
                          shape="pill"
                          refraction="none"
                          className="rounded-full px-4 py-2.5 text-xs font-medium text-white/85 flex items-center gap-1.5 cursor-pointer"
                        >
                          <Github className="w-3.5 h-3.5" /> GitHub
                        </LiquidGlass>
                      </LiquidTiltSurface>
                      <LiquidTiltSurface maxTilt={2.5}>
                        <Link
                          to={`/projects/${project.slug}`}
                          onClick={(e) =>
                            handleCaseStudyClick(
                              e,
                              project.slug,
                              mediaSlotsRef.current.get(project.id) ?? null,
                            )
                          }
                        >
                          <LiquidGlass
                            variant="strong"
                            shape="pill"
                            className="rounded-full px-5 py-2.5 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                          >
                            View Details <ArrowUpRight className="w-3.5 h-3.5" />
                          </LiquidGlass>
                        </Link>
                      </LiquidTiltSurface>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="pointer-events-none absolute bottom-6 left-0 right-0 z-30 px-10 xl:px-16">
            <div className="max-w-7xl mx-auto">
              <LiquidGlass
                shape="pill"
                interactive={false}
                refraction="none"
                className="rounded-full px-5 py-3 flex items-center justify-between gap-6"
              >
                <TelemetryScramble
                  text="// ARCHIVES — HORIZONTAL SHOWCASE"
                  trigger="replay"
                  replayKey={activeSlide}
                  duration={0.22}
                  revealDelay={0}
                  speed={0.85}
                  className="section-eyebrow whitespace-nowrap inline-block"
                />
                <div className="flex-1 h-[1px] bg-white/15 relative overflow-hidden rounded-full">
                  <div
                    ref={progressFillRef}
                    className="absolute inset-0 bg-white origin-left will-change-transform"
                    style={{ transform: 'scaleX(0)' }}
                  />
                </div>
                <TelemetryScramble
                  text={`${String(activeSlide + 1).padStart(2, '0')} / ${String(featuredProjects.length).padStart(2, '0')}`}
                  trigger="replay"
                  replayKey={activeSlide}
                  duration={0.22}
                  revealDelay={0}
                  speed={0.85}
                  className="font-mono text-xs tabular-nums tracking-[0.18em] text-white/85 whitespace-nowrap inline-block"
                />
              </LiquidGlass>
            </div>
          </div>
        </div>
      )}

      <div className={`${showHorizontalStage ? 'lg:hidden' : 'block'} relative pt-16 sm:pt-20 pb-14 sm:pb-18 px-6 sm:px-8 md:px-16`}>
        <div className="relative z-10 container mx-auto">
          <div data-nav-anchor="" className="mb-10 sm:mb-14">
            <div className="mb-4">
              <TelemetryScramble
                text="// ARCHIVES"
                className="section-eyebrow inline-block"
              />
            </div>
            <EditorialHeading
              as="h2"
              className="font-heading italic text-white text-4xl sm:text-5xl md:text-6xl font-display-section"
            >
              Featured Projects
            </EditorialHeading>
          </div>

          <div className="flex flex-col gap-6 sm:gap-8">
            {featuredProjects.map((project) => (
              <article
                key={project.id}
                data-vertical-project-card
                aria-label={`Project: ${project.title}`}
                className="group"
              >
                <LiquidGlass refraction="none" shape="rounded" className="rounded-2xl overflow-hidden flex flex-col">
                  <Link
                    to={`/projects/${project.slug}`}
                    data-cursor="view"
                    onClick={(e) =>
                      handleCaseStudyClick(
                        e,
                        project.slug,
                        mobileMediaSlotsRef.current.get(project.id) ?? null,
                      )
                    }
                    className="block"
                  >
                    <div
                      ref={(el) => {
                        if (el) mobileMediaSlotsRef.current.set(project.id, el);
                        else mobileMediaSlotsRef.current.delete(project.id);
                      }}
                      className="aspect-[16/10] relative overflow-hidden"
                    >
                      <img
                        src={project.image}
                        alt={project.title}
                        width={1600}
                        height={800}
                        loading="lazy"
                        decoding="async"
                        style={{ opacity: activeCaseStudyId === project.id ? 0 : 1 }}
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                      <span className="absolute top-3 left-3 text-[10px] text-white/80 uppercase tracking-[0.18em] font-mono tabular-nums liquid-glass rounded-full px-3 py-1">
                        {project.indexLabel} / {project.year}
                      </span>
                    </div>
                  </Link>

                  <div className="p-5 sm:p-7 flex flex-col">
                    {project.highlight && (
                      <span className="text-xs font-body italic text-[#A1A1AA] mb-2">{project.highlight}</span>
                    )}
                    <h3 className="font-heading italic text-3xl text-white mb-2 leading-[1.04] tracking-[-0.02em] heading-balance">{project.title}</h3>
                    <p className="text-xs sm:text-sm text-zinc-300 font-body font-light leading-relaxed max-w-[58ch] prose-pretty mb-5">
                      {project.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5 mb-5">
                      {project.tech.map((t) => (
                        <span key={t} className="liquid-glass rounded-full px-2.5 py-1 text-[10px] text-white/75 font-body">
                          {t}
                        </span>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-white/[0.06]">
                      <Link
                        to={`/projects/${project.slug}`}
                        data-cursor="view"
                        onClick={(e) =>
                          handleCaseStudyClick(
                            e,
                            project.slug,
                            mobileMediaSlotsRef.current.get(project.id) ?? null,
                          )
                        }
                        className="text-[11px] uppercase tracking-widest text-white/90 flex items-center gap-1.5 font-medium"
                      >
                        View Details <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                      {project.live && (
                        <a
                          href={project.live}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] uppercase tracking-widest text-white/55 hover:text-white transition-colors flex items-center gap-1.5"
                        >
                          <Globe className="w-3.5 h-3.5" /> Live Demo
                        </a>
                      )}
                      <a
                        href={project.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] uppercase tracking-widest text-white/45 hover:text-white transition-colors flex items-center gap-1.5"
                      >
                        <Github className="w-3.5 h-3.5" /> GitHub
                      </a>
                    </div>
                  </div>
                </LiquidGlass>
              </article>
            ))}
          </div>
        </div>
      </div>

      <div className="relative py-14 sm:py-20 px-6 sm:px-8 md:px-16 lg:px-20 overflow-x-clip">
        <div className="container mx-auto max-w-7xl">
          <div className="mb-6 sm:mb-8 flex items-center gap-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 liquid-glass rounded-xl flex items-center justify-center">
              <Code2 className="w-4 h-4 sm:w-5 sm:h-5 text-white/60" />
            </div>
            <h3 className="text-xs uppercase tracking-widest text-white/60 font-body">More Builds</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {compactProjects.map((project) => (
              <article
                key={project.id}
                data-more-build-card
                aria-label={`Project: ${project.title}`}
                className="group will-change-transform"
              >
                <LiquidTiltSurface maxTilt={3.5} className="h-full">
                  <Link
                    to={`/projects/${project.slug}`}
                    data-cursor="view"
                    onClick={(e) =>
                      handleCaseStudyClick(
                        e,
                        project.slug,
                        compactMediaSlotsRef.current.get(project.id) ?? null,
                      )
                    }
                    className="block h-full"
                  >
                    <LiquidGlass
                      refraction="none"
                      shape="rounded"
                      className="rounded-2xl hover:bg-white/[0.025] transition-all duration-500 overflow-hidden flex flex-row h-full"
                    >
                      {project.image && (
                        <div
                          ref={(el) => {
                            if (el) compactMediaSlotsRef.current.set(project.id, el);
                            else compactMediaSlotsRef.current.delete(project.id);
                          }}
                          className="relative w-28 sm:w-36 md:w-44 flex-shrink-0 overflow-hidden"
                        >
                          <img
                            src={project.image}
                            alt={project.title}
                            loading="lazy"
                            decoding="async"
                            style={{ opacity: activeCaseStudyId === project.id ? 0 : 1 }}
                            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          <div className="absolute inset-0 bg-black/20 group-hover:bg-black/5 transition-colors duration-500" />
                        </div>
                      )}

                      <div className="flex-1 p-4 sm:p-5 flex flex-col justify-center min-h-[120px]">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[9px] text-white/35 uppercase tracking-[0.18em] font-mono tabular-nums">
                            {project.id}
                          </span>
                          <span className="text-[10px] font-mono tabular-nums text-white/30">{project.year}</span>
                        </div>
                        <h4 className="font-heading italic text-lg sm:text-xl text-white mb-0.5 leading-[1.08] heading-balance group-hover:text-white/90 transition-colors">
                          {project.title}
                        </h4>
                        <p className="text-[10px] sm:text-xs text-[#A1A1AA] font-body font-light mb-2 leading-relaxed prose-pretty">
                          {project.tagline}
                        </p>
                        <div className="flex flex-wrap gap-1 mb-2">
                          {project.tech.slice(0, 4).map((t) => (
                            <span key={t} className="liquid-glass rounded-full px-2 py-0.5 text-[8px] text-white/60 font-body">
                              {t}
                            </span>
                          ))}
                        </div>
                        <div className="flex items-center gap-3 mt-auto">
                          <span className="text-[9px] uppercase tracking-widest text-white/70 flex items-center gap-1 font-medium">
                            Details <ArrowUpRight className="w-2.5 h-2.5" />
                          </span>
                          <span
                            data-cursor="pointer"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              window.open(project.github, '_blank');
                            }}
                            className="text-[9px] uppercase tracking-widest text-white/40 hover:text-white transition-colors flex items-center gap-1 cursor-pointer"
                          >
                            <Github className="w-2.5 h-2.5" /> GitHub
                          </span>
                        </div>
                      </div>
                    </LiquidGlass>
                  </Link>
                </LiquidTiltSurface>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
