import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { ExternalLink, FileDown, FileText } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { usePerformance } from '../context/PerformanceContext';
import { getCachedResumePdfBytes, loadResumePdfBytes } from '../lib/resumePrewarm';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

let workerWarmPromise: Promise<unknown> | null = null;
export function preloadPdfWorker(): Promise<unknown> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (!workerWarmPromise) {
    workerWarmPromise = fetch(pdfWorkerUrl).catch(() => undefined);
  }
  return workerWarmPromise;
}

interface PdfLinkRegion {
  id: string;
  url: string;
  leftPct: number;
  topPct: number;
  widthPct: number;
  heightPct: number;
}

interface RenderedPdfPage {
  pageNumber: number;
  width: number;
  height: number;
  links: PdfLinkRegion[];
}

interface PdfCanvasViewerProps {
  url: string;
  fileName: string;
}

export default function PdfCanvasViewer({ url, fileName }: PdfCanvasViewerProps) {
  const { tier } = usePerformance();
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasMapRef = useRef<Map<number, HTMLCanvasElement>>(new Map());
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);

  const [containerWidth, setContainerWidth] = useState(0);
  const [pages, setPages] = useState<RenderedPdfPage[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [hasPaintedFirstPage, setHasPaintedFirstPage] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      if (el.clientWidth <= 0) return;
      const next = Math.max(260, Math.floor(el.clientWidth));
      setContainerWidth((prev) => (Math.abs(prev - next) >= 4 ? next : prev));
    };

    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    let activeTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
    setStatus('loading');
    setHasPaintedFirstPage(false);

    const openDocument = async () => {
      const cached = getCachedResumePdfBytes() ?? (await loadResumePdfBytes());
      if (cancelled) return;

      const loadingTask = cached ? pdfjsLib.getDocument({ data: cached }) : pdfjsLib.getDocument({ url });
      activeTask = loadingTask;

      const doc = await loadingTask.promise;
      if (cancelled) {
        void loadingTask.destroy();
        return;
      }
      pdfDocRef.current = doc;
      setPages(
        Array.from({ length: doc.numPages }, (_, index) => ({
          pageNumber: index + 1,
          width: 0,
          height: 0,
          links: [],
        })),
      );
      setStatus('ready');
    };

    void openDocument().catch(() => {
      if (!cancelled) setStatus('error');
    });

    return () => {
      cancelled = true;
      void activeTask?.destroy();
      pdfDocRef.current = null;
    };
  }, [url]);

  useEffect(() => {
    const doc = pdfDocRef.current;
    if (!doc || containerWidth <= 0 || pages.length === 0) return;

    let cancelled = false;
    const renderTasks: Array<{ cancel: () => void }> = [];

    const renderAllPages = async () => {
      const maxDpr = tier === 'medium' ? 1.5 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const nextPages: RenderedPdfPage[] = [];

      for (let i = 1; i <= doc.numPages; i += 1) {
        const page = await doc.getPage(i);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const cssScale = containerWidth / baseViewport.width;
        const viewport = page.getViewport({ scale: cssScale });

        const canvas = canvasMapRef.current.get(i);
        if (canvas) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            canvas.width = Math.max(1, Math.floor(viewport.width * dpr));
            canvas.height = Math.max(1, Math.floor(viewport.height * dpr));
            canvas.style.width = `${Math.floor(viewport.width)}px`;
            canvas.style.height = `${Math.floor(viewport.height)}px`;

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, viewport.width, viewport.height);

            const task = page.render({
              canvas,
              canvasContext: ctx,
              viewport,
            });
            renderTasks.push(task);
            try {
              await task.promise;
              if (!cancelled && i === 1) {
                setHasPaintedFirstPage(true);
              }
            } catch {
              if (cancelled) return;
            }
          }
        }

        const annotations = await page.getAnnotations();
        if (cancelled) return;

        const links: PdfLinkRegion[] = [];
        for (let a = 0; a < annotations.length; a += 1) {
          const ann = annotations[a] as { subtype?: string; url?: string; rect?: number[] };
          if (ann.subtype === 'Link' && typeof ann.url === 'string' && Array.isArray(ann.rect) && ann.rect.length >= 4) {
            const [x1, y1] = viewport.convertToViewportPoint(ann.rect[0], ann.rect[1]) as [number, number];
            const [x2, y2] = viewport.convertToViewportPoint(ann.rect[2], ann.rect[3]) as [number, number];
            const left = Math.min(x1, x2);
            const top = Math.min(y1, y2);
            const w = Math.abs(x2 - x1);
            const h = Math.abs(y2 - y1);
            if (w > 1 && h > 1 && viewport.width > 0 && viewport.height > 0) {
              links.push({
                id: `${i}-${a}`,
                url: ann.url,
                leftPct: (left / viewport.width) * 100,
                topPct: (top / viewport.height) * 100,
                widthPct: (w / viewport.width) * 100,
                heightPct: (h / viewport.height) * 100,
              });
            }
          }
        }

        nextPages.push({
          pageNumber: i,
          width: Math.floor(viewport.width),
          height: Math.floor(viewport.height),
          links,
        });
      }

      if (!cancelled) {
        setPages(nextPages);
      }
    };

    void renderAllPages();

    return () => {
      cancelled = true;
      renderTasks.forEach((t) => {
        try {
          t.cancel();
        } catch {
          // noop
        }
      });
    };
  }, [containerWidth, pages.length, tier]);

  if (status === 'error') {
    return (
      <div className="p-8 sm:p-12 text-center flex flex-col items-center justify-center gap-4 min-h-[380px] text-white">
        <FileText className="w-9 h-9 text-[#99F6E4]" aria-hidden="true" />
        <p className="text-sm sm:text-base font-body text-white/85 max-w-md">
          Unable to load the inline PDF canvas preview. Open or download the PDF file directly below.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <GlassButton
            asChild
            size="md"
            material="tinted"
            icon={<ExternalLink />}
            data-cursor="pointer"
            className="bg-white text-black font-semibold"
          >
            <a href={url} target="_blank" rel="noopener noreferrer">
              Open PDF
            </a>
          </GlassButton>
          <GlassButton
            asChild
            size="md"
            tint={0.35}
            icon={<FileDown />}
            data-cursor="pointer"
            className="text-white"
          >
            <a href={url} download={fileName}>
              Download PDF
            </a>
          </GlassButton>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative w-full flex flex-col items-center gap-4">
      {!hasPaintedFirstPage && (
        <div
          data-cursor-surface="light"
          className={`${
            pages.length > 0 ? 'absolute inset-x-0 top-0 z-10 pointer-events-none ' : ''
          }w-full aspect-[1/1.414] rounded-xl bg-white shadow-[0_8px_30px_rgba(0,0,0,0.35)] border border-neutral-200/80`}
        />
      )}

      {pages.map((page) => (
        <div
          key={page.pageNumber}
          data-cursor-surface="light"
          className={`relative w-full bg-white rounded-xl overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,0.35)] border border-neutral-200/80 transition-opacity duration-300 ease-out ${
            hasPaintedFirstPage ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <canvas
            ref={(node) => {
              if (node) canvasMapRef.current.set(page.pageNumber, node);
              else canvasMapRef.current.delete(page.pageNumber);
            }}
            className="block w-full h-auto"
          />

          {page.links.map((link) => (
            <a
              key={link.id}
              href={link.url}
              target={link.url.startsWith('mailto:') ? undefined : '_blank'}
              rel={link.url.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
              aria-label={`Open link: ${link.url}`}
              data-cursor="pointer"
              data-cursor-surface="light"
              className="absolute z-10 rounded-xs hover:bg-teal-500/12 transition-colors"
              style={{
                left: `${link.leftPct}%`,
                top: `${link.topPct}%`,
                width: `${link.widthPct}%`,
                height: `${link.heightPct}%`,
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
