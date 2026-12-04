import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { Analytics } from '@vercel/analytics/react';
import App from './App.tsx';
import ProjectPage from './pages/ProjectPage.tsx';
import SujalOSPage from './pages/SujalOSPage.tsx';
import BlogIndexPage from './pages/BlogIndexPage.tsx';
import BlogPostPage from './pages/BlogPostPage.tsx';
import LiquidGlassToolPage from './pages/LiquidGlassToolPage.tsx';
import LiquidCursor from './components/LiquidCursor.tsx';
import LiquidGlassFilter from './components/LiquidGlassFilter.tsx';
import { SmoothScrollProvider } from './context/SmoothScrollContext.tsx';
import { SoundProvider } from './context/SoundContext.tsx';
import { PreloaderProvider } from './context/PreloaderContext.tsx';
import { PerformanceProvider } from './context/PerformanceContext.tsx';
import { CaseStudyProvider } from './context/CaseStudyContext.tsx';
import { CommandPaletteProvider } from './context/CommandPaletteContext.tsx';
import { RouteTransitionProvider } from './context/RouteTransitionContext.tsx';
import ProjectCaseStudyOverlay from './components/ProjectCaseStudyOverlay.tsx';
import CommandPalette from './components/CommandPalette.tsx';
import AgentActionToast from './components/AgentActionToast.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <SmoothScrollProvider>
          <SoundProvider>
            <PreloaderProvider>
              <PerformanceProvider>
                <CaseStudyProvider>
                  <CommandPaletteProvider>
                    <RouteTransitionProvider>
                      <LiquidGlassFilter />
                      <LiquidCursor />
                      <Routes>
                        <Route path="/" element={<App />} />
                        <Route path="/projects/:slug" element={<ProjectPage />} />
                        <Route path="/sujalOS-spatial-command-deck" element={<SujalOSPage />} />
                        <Route path="/blog" element={<BlogIndexPage />} />
                        <Route path="/blog/:slug" element={<BlogPostPage />} />
                        <Route path="/tools" element={<Navigate to="/tools/liquid-glass-generator" replace />} />
                        <Route path="/tools/liquid-glass-generator" element={<LiquidGlassToolPage />} />
                      </Routes>
                      <ProjectCaseStudyOverlay />
                      <CommandPalette />
                      <AgentActionToast />
                    </RouteTransitionProvider>
                  </CommandPaletteProvider>
                </CaseStudyProvider>
              </PerformanceProvider>
            </PreloaderProvider>
          </SoundProvider>
        </SmoothScrollProvider>
      </BrowserRouter>
    </HelmetProvider>
    <Analytics />
  </StrictMode>,
);

const win = window as Window & { __sujalBootFallbackTimer?: number };
if (win.__sujalBootFallbackTimer !== undefined) {
  window.clearTimeout(win.__sujalBootFallbackTimer);
  delete win.__sujalBootFallbackTimer;
}
requestAnimationFrame(() => {
  document.documentElement.classList.remove('js-boot');
});
