import type gsapType from 'gsap';
import type { ScrollTrigger as ScrollTriggerType } from 'gsap/ScrollTrigger';

export interface LoadedGsap {
  gsap: typeof gsapType;
  ScrollTrigger: typeof ScrollTriggerType;
}

let gsapPromise: Promise<LoadedGsap> | null = null;

export function loadGsap(): Promise<LoadedGsap> {
  if (!gsapPromise) {
    gsapPromise = Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(
      ([gsapMod, scrollTriggerMod]) => {
        const gsap = gsapMod.default;
        const { ScrollTrigger } = scrollTriggerMod;
        gsap.registerPlugin(ScrollTrigger);
        if (typeof window !== 'undefined') {
          ScrollTrigger.config({
            ignoreMobileResize: true,
            autoRefreshEvents: 'visibilitychange,DOMContentLoaded,load',
          });
        }
        return { gsap, ScrollTrigger };
      },
    );
  }
  return gsapPromise;
}
