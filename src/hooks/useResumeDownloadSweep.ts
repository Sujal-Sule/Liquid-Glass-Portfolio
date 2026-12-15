import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { SweepFrom } from '@/components/liquid-glass/glass-sweep';
import { resumeData } from '../data/resume';

type GlassSweepModule = typeof import('@/components/liquid-glass/glass-sweep');

let sweepModulePromise: Promise<GlassSweepModule> | null = null;

function loadSweepModule(): Promise<GlassSweepModule> {
  if (!sweepModulePromise) {
    sweepModulePromise = import('@/components/liquid-glass/glass-sweep');
  }
  return sweepModulePromise;
}

export const BRIGHT_SWEEP_COLORS = ['#18c8ff', '#2f6bff', '#5b3dff', '#19e0c4'] as const;

const NO_DARK_GATHER_TUNE = {
  gather: 0,
  snap: 0,
  hold: 0,
  strike: 0,
  dusk: 0,
  ripple: 0,
  letGo: 0,
  run: 1400,
  wave: {
    travel: 2.3334,
    rimFade: 1.75,
    hairlineLinger: 0.35,
    hairlineFade: 1.4,
    particleLife: 1.4,
    easeX1: 0.22,
    easeY1: 1,
    easeX2: 0.36,
    easeY2: 1,
    amplitude: 34,
    lensWidth: 140,
    aberration: 0.78,
    swell: 22,
    blur: 16,
    blurAhead: 80,
    blurBehind: 210,
    lead: 115,
    tail: 260,
    strength: 0.78,
    rimStrength: 0.72,
  },
} as const;

export interface PreparedResumeDownload {
  href: string;
  isObjectUrl: boolean;
  revoke: () => void;
}

export async function prepareResumePdfDownload(): Promise<PreparedResumeDownload> {
  try {
    const res = await fetch(resumeData.pdfPath);
    if (res.ok) {
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      let revoked = false;
      return {
        href: objectUrl,
        isObjectUrl: true,
        revoke: () => {
          if (revoked) return;
          revoked = true;
          URL.revokeObjectURL(objectUrl);
        },
      };
    }
  } catch {
    // fallback to direct static path when blob fetch fails
  }

  return {
    href: resumeData.pdfPath,
    isObjectUrl: false,
    revoke: () => {},
  };
}

export function triggerPreparedPdfDownload(prepared: PreparedResumeDownload | null) {
  const link = document.createElement('a');
  link.href = prepared?.href ?? resumeData.pdfPath;
  link.download = resumeData.pdfFileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  if (prepared?.isObjectUrl) {
    window.setTimeout(() => prepared.revoke(), 10000);
  }
}

export function useResumeDownloadSweep() {
  const [isDownloaded, setIsDownloaded] = useState(false);
  const resetTimerRef = useRef<number | null>(null);
  const downloadTimerRef = useRef<number | null>(null);
  const isBusyRef = useRef(false);
  const warmedElementsRef = useRef(new WeakSet<Element>());
  const cancelWarmupsRef = useRef<Array<() => void>>([]);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
      if (downloadTimerRef.current !== null) {
        window.clearTimeout(downloadTimerRef.current);
      }
      cancelWarmupsRef.current.forEach((cancel) => cancel());
      cancelWarmupsRef.current = [];
    };
  }, []);

  const warmDownloadSweep = useCallback((el: HTMLElement | null, from: SweepFrom = 'center') => {
    if (!el || warmedElementsRef.current.has(el)) return;
    warmedElementsRef.current.add(el);

    void loadSweepModule().then(({ warmSweep }) => {
      if (!el.isConnected) return;
      const cancel = warmSweep(el, from);
      cancelWarmupsRef.current.push(cancel);
    });
  }, []);

  const triggerResumeDownload = useCallback(
    async (
      buttonEl: HTMLElement | null,
      options?: {
        from?: SweepFrom;
        colors?: readonly string[] | null;
        transparent?: boolean;
      },
    ) => {
      if (isBusyRef.current) return;
      isBusyRef.current = true;

      let downloadedOnce = false;
      let prepared: PreparedResumeDownload | null = null;
      const finalizeDownload = () => {
        if (downloadedOnce) return;
        downloadedOnce = true;
        if (downloadTimerRef.current !== null) {
          window.clearTimeout(downloadTimerRef.current);
          downloadTimerRef.current = null;
        }
        triggerPreparedPdfDownload(prepared);
        isBusyRef.current = false;
      };

      try {
        prepared = await prepareResumePdfDownload();

        const change = () => {
          flushSync(() => {
            setIsDownloaded(true);
          });

          if (resetTimerRef.current !== null) {
            window.clearTimeout(resetTimerRef.current);
          }
          resetTimerRef.current = window.setTimeout(() => {
            setIsDownloaded(false);
            resetTimerRef.current = null;
          }, 2200);
        };

        let started = false;
        if (buttonEl) {
          const { sweepPage, sweepFrom } = await loadSweepModule();
          const from = options?.from ?? 'center';
          started = sweepPage({
            ...sweepFrom(buttonEl, from),
            from,
            colors: options?.colors === undefined ? BRIGHT_SWEEP_COLORS : options.colors,
            transparent: options?.transparent ?? true,
            tune: NO_DARK_GATHER_TUNE,
            work: Promise.resolve(),
            change,
            onStart: (waveDurationMs) => {
              const triggerDelayMs = Math.round(waveDurationMs * 0.8);
              if (downloadTimerRef.current !== null) {
                window.clearTimeout(downloadTimerRef.current);
              }
              downloadTimerRef.current = window.setTimeout(() => {
                downloadTimerRef.current = null;
                finalizeDownload();
              }, triggerDelayMs);
            },
            onComplete: finalizeDownload,
          });
        }

        if (!started) {
          change();
          finalizeDownload();
        }
      } catch {
        if (downloadTimerRef.current !== null) {
          window.clearTimeout(downloadTimerRef.current);
          downloadTimerRef.current = null;
        }
        prepared?.revoke();
        isBusyRef.current = false;
      }
    },
    [],
  );

  return {
    isDownloaded,
    warmDownloadSweep,
    triggerResumeDownload,
  };
}
