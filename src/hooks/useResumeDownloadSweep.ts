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
  const isBusyRef = useRef(false);
  const warmedElementsRef = useRef(new WeakSet<Element>());
  const cancelWarmupsRef = useRef<Array<() => void>>([]);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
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
      options?: { from?: SweepFrom; colors?: readonly string[] | null },
    ) => {
      if (isBusyRef.current) return;
      isBusyRef.current = true;

      let downloadedOnce = false;
      let prepared: PreparedResumeDownload | null = null;
      const finalizeDownload = () => {
        if (downloadedOnce) return;
        downloadedOnce = true;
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
          const from = options?.from ?? 'top';
          started = sweepPage({
            ...sweepFrom(buttonEl, from),
            from,
            colors: options?.colors === undefined ? null : options.colors,
            tune: NO_DARK_GATHER_TUNE,
            work: Promise.resolve(),
            change,
            onComplete: finalizeDownload,
          });
        }

        if (!started) {
          change();
          finalizeDownload();
        }
      } catch {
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
