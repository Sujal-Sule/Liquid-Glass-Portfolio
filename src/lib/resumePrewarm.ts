import { resumeData } from '../data/resume';

let prewarmPromise: Promise<void> | null = null;
let cachedPdfBytes: Uint8Array | null = null;
let pdfFetchPromise: Promise<Uint8Array | null> | null = null;
let componentPromise: Promise<typeof import('../components/PdfCanvasViewer')> | null = null;

export function hasResumePrewarmStarted(): boolean {
  return prewarmPromise !== null;
}

export function getCachedResumePdfBytes(): Uint8Array | null {
  return cachedPdfBytes ? cachedPdfBytes.slice() : null;
}

export function loadResumePdfBytes(): Promise<Uint8Array | null> {
  if (cachedPdfBytes) {
    return Promise.resolve(cachedPdfBytes.slice());
  }
  if (!pdfFetchPromise) {
    pdfFetchPromise = fetch(resumeData.pdfPath)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((buf) => {
        cachedPdfBytes = new Uint8Array(buf);
        return cachedPdfBytes.slice();
      })
      .catch(() => null);
  }
  return pdfFetchPromise;
}

export function loadPdfCanvasViewerComponent(): Promise<typeof import('../components/PdfCanvasViewer')> {
  if (!componentPromise) {
    componentPromise = import('../components/PdfCanvasViewer');
  }
  return componentPromise;
}

export function preloadResumeViewer(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (!prewarmPromise) {
    prewarmPromise = Promise.all([
      loadPdfCanvasViewerComponent().then((mod) => mod.preloadPdfWorker()),
      loadResumePdfBytes(),
      import('pdfjs-dist'),
    ]).then(() => undefined);
  }
  return prewarmPromise;
}
