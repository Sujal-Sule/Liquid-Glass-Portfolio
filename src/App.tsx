import { SpeedInsights } from '@vercel/speed-insights/react';
import LiquidPreloader from './components/LiquidPreloader';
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
import ContactSection from './sections/ContactSection';
import FooterSection from './sections/FooterSection';

export default function App() {
  useRouteSeo('/');
  const { isPreloaderDone, isCurtainMounted } = usePreloader();

  return (
    <main className="relative min-h-screen bg-[#050507] text-white selection:bg-white/20" role="main">
      <AmbientObsidianBackdrop />

      {/* SEO: Screen-reader-only h1 for proper heading hierarchy */}
      <h1 className="sr-only">Sujal Sule — MERN Stack Developer, Full-Stack Engineer & Hackathon Builder from India</h1>

      {/* Vercel Speed Insights */}
      <SpeedInsights />

      {isCurtainMounted && <LiquidPreloader />}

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

        <AboutSection />

        {/* Section 4: Experience & Leadership */}
        <ExperienceSection />

        {/* Section 5: Tech Stack */}
        <TechStackSection />

        {/* Section 5: Featured Projects */}
        <ProjectsSection />

        {/* Section 6: Hackathons */}
        <HackathonsSection />

        {/* Section 7: Contact */}
        <ContactSection />

        {/* Footer */}
        <FooterSection />
      </div>
    </main>
  );
}
