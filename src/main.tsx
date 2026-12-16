import { StrictMode, Suspense, lazy, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { Analytics } from '@vercel/analytics/react';
import App from './App.tsx';
import type { AgentToastPayload } from './components/AgentActionToast.tsx';
import LiquidGlassFilter from './components/LiquidGlassFilter.tsx';
import { SmoothScrollProvider } from './context/SmoothScrollContext.tsx';
import { SoundProvider } from './context/SoundContext.tsx';
import { PreloaderProvider } from './context/PreloaderContext.tsx';
import { PerformanceProvider } from './context/PerformanceContext.tsx';
import { CaseStudyProvider, useCaseStudy } from './context/CaseStudyContext.tsx';
import { CommandPaletteProvider, useCommandPalette } from './context/CommandPaletteContext.tsx';
import { RouteTransitionProvider } from './context/RouteTransitionContext.tsx';
import './index.css';

const ProjectPage = lazy(() => import('./pages/ProjectPage.tsx'));
const SujalOSPage = lazy(() => import('./pages/SujalOSPage.tsx'));
const BlogIndexPage = lazy(() => import('./pages/BlogIndexPage.tsx'));
const BlogPostPage = lazy(() => import('./pages/BlogPostPage.tsx'));
const LiquidGlassToolPage = lazy(() => import('./pages/LiquidGlassToolPage.tsx'));
const ProjectCaseStudyOverlay = lazy(() => import('./components/ProjectCaseStudyOverlay.tsx'));
const CommandPalette = lazy(() => import('./components/CommandPalette.tsx'));
const AgentActionToast = lazy(() => import('./components/AgentActionToast.tsx'));
const LiquidCursor = lazy(() => import('./components/LiquidCursor.tsx'));

function DeferredGlobalChrome() {
  const { isOpen } = useCommandPalette();
  const { activeCaseStudy } = useCaseStudy();
  const [hasOpenedPalette, setHasOpenedPalette] = useState(false);
  const [hasOpenedCaseStudy, setHasOpenedCaseStudy] = useState(false);
  const [chromeReady, setChromeReady] = useState(false);
  const [pendingToast, setPendingToast] = useState<AgentToastPayload | null>(null);
  const [hasToastTriggered, setHasToastTriggered] = useState(false);

  useEffect(() => {
    const onToast = (event: Event) => {
      const detail = (event as CustomEvent<AgentToastPayload>).detail;
      if (!detail?.message?.trim()) return;
      setPendingToast(detail);
      setHasToastTriggered(true);
    };

    window.addEventListener('sujal:agent-toast', onToast);
    return () => {
      window.removeEventListener('sujal:agent-toast', onToast);
    };
  }, []);

  useEffect(() => {
    if (isOpen) setHasOpenedPalette(true);
  }, [isOpen]);

  useEffect(() => {
    if (activeCaseStudy) setHasOpenedCaseStudy(true);
  }, [activeCaseStudy]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' || event.pointerType === '') {
        setChromeReady(true);
        window.removeEventListener('pointermove', onPointerMove);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  return (
    <Suspense fallback={null}>
      {chromeReady && <LiquidCursor />}
      {hasToastTriggered && <AgentActionToast initialToast={pendingToast} />}
      {(isOpen || hasOpenedPalette) && <CommandPalette />}
      {(activeCaseStudy || hasOpenedCaseStudy) && <ProjectCaseStudyOverlay />}
    </Suspense>
  );
}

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
                      <Suspense fallback={<div className="min-h-screen bg-[#050507]" />}>
                        <Routes>
                          <Route path="/" element={<App />} />
                          <Route path="/projects/:slug" element={<ProjectPage />} />
                          <Route path="/sujalOS-spatial-command-deck" element={<SujalOSPage />} />
                          <Route path="/blog" element={<BlogIndexPage />} />
                          <Route path="/blog/:slug" element={<BlogPostPage />} />
                          <Route
                            path="/tools"
                            element={<Navigate to="/tools/liquid-glass-generator" replace />}
                          />
                          <Route
                            path="/tools/liquid-glass-generator"
                            element={<LiquidGlassToolPage />}
                          />
                        </Routes>
                      </Suspense>
                      <DeferredGlobalChrome />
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
