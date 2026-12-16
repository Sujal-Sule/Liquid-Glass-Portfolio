import { useEffect, useRef, type ElementType, type ReactNode } from 'react';
import type gsap from 'gsap';
import { loadGsapSetup } from '../hooks/useDeferredGsap';
import { usePostPaintReady } from '../hooks/usePostPaintReady';

interface EditorialHeadingProps {
  as?: ElementType;
  children: ReactNode;
  className?: string;
  trigger?: 'mount' | 'scroll' | 'manual';
  startWhen?: boolean;
  delay?: number;
  start?: string;
  once?: boolean;
  containerAnimation?: unknown;
}

export default function EditorialHeading({
  as: Component = 'h2',
  children,
  className = '',
  trigger = 'scroll',
  startWhen = true,
  delay = 0,
  start = 'top 84%',
  once = true,
  containerAnimation,
}: EditorialHeadingProps) {
  const headingRef = useRef<HTMLElement | null>(null);
  const postPaintReady = usePostPaintReady(160);

  useEffect(() => {
    const el = headingRef.current;
    if (!el || !startWhen || (trigger === 'scroll' && !postPaintReady)) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || trigger === 'manual' || trigger === 'mount') {
      el.style.opacity = '1';
      el.style.visibility = 'visible';
      return;
    }

    let cancelled = false;
    let ctx: { revert: () => void } | null = null;

    const runSplit = async () => {
      const { gsap, SplitText, scheduleChunkedWork, scheduleScrollTriggerRefresh } =
        await loadGsapSetup();
      if (cancelled || !headingRef.current) return;

      const initSplit = () => {
        if (cancelled || !headingRef.current) return;

        ctx = gsap.context(() => {
          SplitText.create(el, {
            type: 'lines',
            mask: 'lines',
            autoSplit: true,
            aria: 'auto',
            onSplit: (self) => {
              self.masks.forEach((mask) => {
                mask.classList.add('editorial-line-mask');
              });
              gsap.set(el, { autoAlpha: 1, opacity: 1 });

              return gsap.from(self.lines, {
                yPercent: 112,
                rotateZ: 0.8,
                duration: 0.95,
                delay,
                stagger: 0.085,
                ease: 'power4.out',
                force3D: true,
                clearProps: 'transform',
                scrollTrigger:
                  trigger === 'scroll'
                    ? {
                        trigger: el,
                        start,
                        once,
                        ...(containerAnimation
                          ? { containerAnimation: containerAnimation as gsap.core.Animation }
                          : {}),
                      }
                    : undefined,
              });
            },
          });
        }, el);

        if (!cancelled) scheduleScrollTriggerRefresh();
      };

      scheduleChunkedWork(initSplit, () => cancelled || !headingRef.current);
    };

    const queueRunSplit = () => {
      if (!cancelled) void runSplit();
    };

    if (document.fonts?.ready) {
      document.fonts.ready.then(queueRunSplit);
    } else {
      queueRunSplit();
    }

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [startWhen, trigger, postPaintReady, delay, start, once, containerAnimation]);

  return (
    <Component
      ref={headingRef}
      className={className}
      style={trigger === 'scroll' ? { opacity: 0 } : undefined}
    >
      {children}
    </Component>
  );
}
