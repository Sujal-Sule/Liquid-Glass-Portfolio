import { useEffect, useRef, useState, CSSProperties } from 'react';

interface FadingVideoProps {
  src: string;
  className?: string;
  style?: CSSProperties;
  maxOpacity?: number;
  fadeTop?: number;
  fadeBottom?: number;
  softMask?: boolean;
  playbackRate?: number;
  /** Controls video preloading. Use 'auto' for above-fold hero, 'none' for below-fold. Default: 'none' */
  preload?: 'none' | 'metadata' | 'auto';
  deferUntilScroll?: boolean;
}

const FADE_MS = 1000;

export default function FadingVideo({
  src,
  className,
  style,
  maxOpacity = 1,
  fadeTop = 0,
  fadeBottom = 0,
  softMask = false,
  playbackRate = 1,
  preload = 'none',
  deferUntilScroll = false,
}: FadingVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const fadeRequestId = useRef<number | null>(null);
  
  const [shouldLoad, setShouldLoad] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const hasFadedIn = useRef(false);

  const fadeTo = (targetOpacity: number, duration: number) => {
    if (!videoRef.current) return;
    
    if (fadeRequestId.current !== null) {
      cancelAnimationFrame(fadeRequestId.current);
    }

    const startOpacity = parseFloat(videoRef.current.style.opacity || '0');
    const startTime = performance.now();

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      const currentOpacity = startOpacity + (targetOpacity - startOpacity) * progress;
      if (videoRef.current) {
        videoRef.current.style.opacity = currentOpacity.toString();
      }

      if (progress < 1) {
        fadeRequestId.current = requestAnimationFrame(animate);
      } else {
        fadeRequestId.current = null;
      }
    };

    fadeRequestId.current = requestAnimationFrame(animate);
  };

  // Intersection Observer to defer video src attachment until near viewport and pause off-screen
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      setShouldLoad(true);
      setIsInView(true);
      return;
    }

    let observer: IntersectionObserver | null = null;
    const armObserver = () => {
      if (observer) return;
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setShouldLoad(true);
            setIsInView(true);
          } else {
            setIsInView(false);
          }
        },
        {
          rootMargin: '250px',
          threshold: 0,
        },
      );
      observer.observe(container);
    };

    if (!deferUntilScroll || window.scrollY > 12) {
      armObserver();
      return () => {
        observer?.disconnect();
      };
    }

    const onScrollIntent = () => {
      removeIntentListeners();
      armObserver();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === 'ArrowDown' ||
        e.key === 'PageDown' ||
        e.key === 'End' ||
        e.key === ' '
      ) {
        onScrollIntent();
      }
    };

    function removeIntentListeners() {
      window.removeEventListener('scroll', onScrollIntent);
      window.removeEventListener('wheel', onScrollIntent);
      window.removeEventListener('touchmove', onScrollIntent);
      window.removeEventListener('sujal:nav-jump', onScrollIntent);
      window.removeEventListener('keydown', onKeyDown);
    }

    window.addEventListener('scroll', onScrollIntent, { passive: true });
    window.addEventListener('wheel', onScrollIntent, { passive: true });
    window.addEventListener('touchmove', onScrollIntent, { passive: true });
    window.addEventListener('sujal:nav-jump', onScrollIntent);
    window.addEventListener('keydown', onKeyDown);

    return () => {
      removeIntentListeners();
      observer?.disconnect();
    };
  }, [deferUntilScroll]);

  // Handle source changes - reset fade state
  useEffect(() => {
    hasFadedIn.current = false;
    if (videoRef.current) {
      videoRef.current.style.opacity = '0';
    }
  }, [src]);

  // Control video play/pause and opacity fade-in
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !shouldLoad) return;

    const syncPlaybackRate = () => {
      video.defaultPlaybackRate = playbackRate;
      if (Math.abs(video.playbackRate - playbackRate) > 0.001) {
        video.playbackRate = playbackRate;
      }
    };

    syncPlaybackRate();

    const handlePlaying = () => {
      syncPlaybackRate();
      if (!hasFadedIn.current) {
        fadeTo(maxOpacity, FADE_MS);
        hasFadedIn.current = true;
      } else {
        video.style.opacity = maxOpacity.toString();
      }
    };

    video.addEventListener('playing', handlePlaying);

    if (isInView) {
      syncPlaybackRate();
      video.play().catch(() => {
        // Safe catch for autoplay restrictions
      });
    } else {
      video.pause();
    }

    return () => {
      if (fadeRequestId.current !== null) {
        cancelAnimationFrame(fadeRequestId.current);
      }
      video.removeEventListener('playing', handlePlaying);
    };
  }, [shouldLoad, isInView, maxOpacity, playbackRate, src]);

  const maskStyle: CSSProperties = softMask
    ? {
        WebkitMaskImage:
          'radial-gradient(ellipse 84% 76% at 50% 50%, #000 30%, transparent 94%)',
        maskImage:
          'radial-gradient(ellipse 84% 76% at 50% 50%, #000 30%, transparent 94%)',
      }
    : {};

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={className}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: 0,
        ...maskStyle,
      }}
    >
      <video
        ref={videoRef}
        src={shouldLoad ? src : undefined}
        aria-hidden="true"
        style={{
          opacity: 0,
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          ...style,
        }}
        muted
        playsInline
        loop
        preload={shouldLoad ? preload : 'none'}
        onLoadedMetadata={(e) => {
          e.currentTarget.defaultPlaybackRate = playbackRate;
          e.currentTarget.playbackRate = playbackRate;
        }}
        onPlay={(e) => {
          e.currentTarget.defaultPlaybackRate = playbackRate;
          e.currentTarget.playbackRate = playbackRate;
        }}
      />

      {fadeTop > 0 && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: `${fadeTop}%`,
            background: 'linear-gradient(to bottom, #050507, transparent)',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />
      )}

      {fadeBottom > 0 && (
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: `${fadeBottom}%`,
            background: 'linear-gradient(to top, #050507, transparent)',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />
      )}
    </div>
  );
}
