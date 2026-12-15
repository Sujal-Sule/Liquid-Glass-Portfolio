import { useEffect, useRef, type CSSProperties, type ElementType } from 'react';
import { gsap } from '../lib/gsapSetup';
import { usePostPaintReady } from '../hooks/usePostPaintReady';

interface TelemetryScrambleProps {
  text: string;
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
  trigger?: 'mount' | 'scroll' | 'replay';
  startWhen?: boolean;
  delay?: number;
  duration?: number;
  revealDelay?: number;
  speed?: number;
  start?: string;
  replayKey?: string | number;
}

const SCRAMBLE_CHARS = '0123456789/—_ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export default function TelemetryScramble({
  text,
  as: Component = 'span',
  className = '',
  style,
  trigger = 'scroll',
  startWhen = true,
  delay = 0,
  duration = 0.75,
  revealDelay = 0.12,
  speed = 0.65,
  start = 'top 88%',
  replayKey,
}: TelemetryScrambleProps) {
  const elRef = useRef<HTMLElement | null>(null);
  const minWidthLockedRef = useRef(false);
  const postPaintReady = usePostPaintReady(220);

  useEffect(() => {
    const el = elRef.current;
    if (!el || !startWhen || (trigger === 'scroll' && !postPaintReady)) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      el.textContent = text;
      return;
    }

    if (!minWidthLockedRef.current) {
      const measured = el.getBoundingClientRect().width;
      if (measured > 0) {
        el.style.minWidth = `${Math.ceil(measured)}px`;
        minWidthLockedRef.current = true;
      }
    }

    const ctx = gsap.context(() => {
      gsap.to(el, {
        duration,
        delay,
        ease: 'none',
        scrambleText: {
          text,
          chars: SCRAMBLE_CHARS,
          revealDelay,
          speed,
        },
        scrollTrigger:
          trigger === 'scroll'
            ? {
                trigger: el,
                start,
                once: true,
              }
            : undefined,
      });
    }, el);

    return () => {
      ctx.revert();
    };
  }, [text, trigger, startWhen, postPaintReady, delay, duration, revealDelay, speed, start, replayKey]);

  return (
    <Component
      ref={elRef}
      className={className}
      style={{
        fontVariantNumeric: 'tabular-nums',
        ...style,
      }}
    >
      {text}
    </Component>
  );
}
