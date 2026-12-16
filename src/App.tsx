import { Suspense, lazy, useEffect, useState } from 'react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import ScrollProgress from './components/ScrollProgress';
import SoundToggle from './components/SoundToggle';
import CommandTrigger from './components/CommandTrigger';
import AmbientObsidianBackdrop from './components/AmbientObsidianBackdrop';
import { usePreloader } from './context/PreloaderContext';
import { useRouteSeo } from './hooks/useRouteSeo';
import Navbar from './sections/Navbar';
import HeroSection from './sections/HeroSection';
import ExpertiseSection from './sections/ExpertiseSection';
import AboutSection from './sections/AboutSection';
import ExperienceSection from './sections/ExperienceSection';
import TechStackSection from './sections/TechStackSection';
import ProjectsSection from './sections/ProjectsSection';
import HackathonsSection from './sections/HackathonsSection';
import ResumeSection from './sections/ResumeSection';
import ContactSection from './sections/ContactSection';
import FooterSection from './sections/FooterSection';

const LiquidPreloader = lazy(() => import('./components/LiquidPreloader'));

function getInitialMountStage(): 0 | 1 | 2 {
  if (typeof window === 'undefined') return 2;
  if (window.location.hash || window.scrollY > 40) return 2;
  return 0;
}

export default function App() {
  useRouteSeo('/');
  const { isPreloaderDone, isCurtainMounted } = usePreloader();
  const [mountStage, setMountStage] = useState<0 | 1 | 2>(getInitialMountStage);

  useEffect(() => {
    if (mountStage >= 2) return;

    let cancelled = false;
    let rafId: number | null = null;
    let timer1: number | null = null;
    let timer2: number | null = null;

    const flushAll = () => {
      if (cancelled) return;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (timer1 !== null) window.clearTimeout(timer1);
      if (timer2 !== null) window.clearTimeout(timer2);
      setMountStage(2);
      removeListeners();
    };

    const removeListeners = () => {
      window.removeEventListener('scroll', flushAll);
      window.removeEventListener('wheel', flushAll);
      window.removeEventListener('touchstart', flushAll);
      window.removeEventListener('hashchange', flushAll);
      window.removeEventListener('sujal:nav-jump', flushAll);
      window.removeEventListener('sujal:resume-prewarm', flushAll);
    };

    window.addEventListener('scroll', flushAll, { passive: true, once: true });
    window.addEventListener('wheel', flushAll, { passive: true, once: true });
    window.addEventListener('touchstart', flushAll, { passive: true, once: true });
    window.addEventListener('hashchange', flushAll, { once: true });
    window.addEventListener('sujal:nav-jump', flushAll, { once: true });
    window.addEventListener('sujal:resume-prewarm', flushAll, { once: true });

    rafId = window.requestAnimationFrame(() => {
      if (cancelled) return;
      timer1 = window.setTimeout(() => {
        if (cancelled) return;
        setMountStage((prev) => (prev < 1 ? 1 : prev));
        timer2 = window.setTimeout(() => {
          if (cancelled) return;
          setMountStage(2);
          removeListeners();
        }, 16);
      }, 0);
    });

    return () => {
      cancelled = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (timer1 !== null) window.clearTimeout(timer1);
      if (timer2 !== null) window.clearTimeout(timer2);
      removeListeners();
    };
  }, [mountStage]);

  return (
    <main className="relative min-h-screen bg-[#050507] text-white selection:bg-white/20" role="main">
      <AmbientObsidianBackdrop />

      {/* SEO: Screen-reader-only h1 for proper heading hierarchy */}
      <h1 className="sr-only">Sujal Sule — MERN Stack Developer, Full-Stack Engineer &amp; Hackathon Builder from India</h1>

      {/* Vercel Speed Insights */}
      <SpeedInsights />

      {isCurtainMounted && (
        <Suspense fallback={null}>
          <LiquidPreloader />
        </Suspense>
      )}

      {/* Scroll progress indicator */}
      {isPreloaderDone && <ScrollProgress />}

      <div className="relative z-10">
        <Navbar />
        <div className="fixed top-4 right-[4.75rem] sm:right-[5.25rem] lg:right-10 xl:right-16 z-50 flex items-center gap-2.5 pointer-events-none">
          <CommandTrigger />
          <SoundToggle />
        </div>

        <div className="relative">
          <HeroSection />
          <ExpertiseSection />
        </div>

        {mountStage >= 1 && (
          <>
            <div className="cv-section">
              <AboutSection />
            </div>

            <div className="cv-section">
              <ExperienceSection />
            </div>

            <div className="cv-section">
              <TechStackSection />
            </div>

            <ProjectsSection />
          </>
        )}

        {mountStage >= 2 && (
          <>
            <div className="cv-section">
              <HackathonsSection />
            </div>

            <div className="cv-section">
              <ResumeSection />
            </div>

            <div className="cv-section">
              <ContactSection />
            </div>

            <div className="cv-section">
              <FooterSection />
            </div>
          </>
        )}
      </div>
    </main>
  );
}
