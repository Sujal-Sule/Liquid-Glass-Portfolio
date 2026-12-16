import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { Flip } from 'gsap/Flip';
import { useGSAP } from '@gsap/react';
import { registerGsapRuntime } from './gsapRuntime';

gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin, Flip, useGSAP);

if (typeof window !== 'undefined') {
  ScrollTrigger.config({
    ignoreMobileResize: true,
    autoRefreshEvents: 'visibilitychange,DOMContentLoaded,load',
  });
}

interface ChunkTask {
  fn: () => void;
  isCancelled?: () => boolean;
}

const chunkQueue: ChunkTask[] = [];
let chunkScheduled = false;
let refreshDebounceId: number | null = null;
let refreshRafId: number | null = null;
let refreshWaitingForQueue = false;

function scheduleNextSlice() {
  if (chunkScheduled || typeof window === 'undefined') return;
  chunkScheduled = true;

  const runner = (deadline?: IdleDeadline) => {
    chunkScheduled = false;
    const start = performance.now();

    while (chunkQueue.length > 0) {
      const elapsed = performance.now() - start;
      const timeLeft = deadline ? deadline.timeRemaining() : 16 - elapsed;
      if (elapsed >= 22 || (deadline && timeLeft < 4 && elapsed > 0)) {
        break;
      }

      const next = chunkQueue.shift();
      if (!next || next.isCancelled?.()) continue;
      next.fn();
    }

    if (chunkQueue.length > 0) {
      scheduleNextSlice();
    } else if (refreshWaitingForQueue) {
      refreshWaitingForQueue = false;
      scheduleScrollTriggerRefresh();
    }
  };

  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback((deadline) => runner(deadline), { timeout: 220 });
  } else {
    window.requestAnimationFrame(() => {
      window.setTimeout(() => runner(), 0);
    });
  }
}

export function scheduleChunkedWork(fn: () => void, isCancelled?: () => boolean): void {
  if (typeof window === 'undefined') {
    if (!isCancelled?.()) fn();
    return;
  }
  chunkQueue.push({ fn, isCancelled });
  scheduleNextSlice();
}

export function scheduleScrollTriggerRefresh(): void {
  if (typeof window === 'undefined') return;
  if (chunkQueue.length > 0 || chunkScheduled) {
    refreshWaitingForQueue = true;
    return;
  }
  if (refreshDebounceId !== null) {
    window.clearTimeout(refreshDebounceId);
  }
  refreshDebounceId = window.setTimeout(() => {
    refreshDebounceId = null;
    if (chunkQueue.length > 0 || chunkScheduled) {
      refreshWaitingForQueue = true;
      return;
    }
    if (refreshRafId !== null) return;
    refreshRafId = window.requestAnimationFrame(() => {
      refreshRafId = null;
      ScrollTrigger.refresh();
    });
  }, 90);
}

registerGsapRuntime({
  refresh: scheduleScrollTriggerRefresh,
  update: () => ScrollTrigger.update(),
  getById: (id) => ScrollTrigger.getById(id),
  forceRefreshAll: () => ScrollTrigger.refresh(),
});

export { gsap, ScrollTrigger, SplitText, ScrambleTextPlugin, Flip, useGSAP };
