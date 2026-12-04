import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { Flip } from 'gsap/Flip';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin, Flip, useGSAP);

let refreshRafId: number | null = null;

export function scheduleScrollTriggerRefresh(): void {
  if (typeof window === 'undefined') return;
  if (refreshRafId !== null) return;
  refreshRafId = window.requestAnimationFrame(() => {
    refreshRafId = null;
    ScrollTrigger.refresh();
  });
}

export { gsap, ScrollTrigger, SplitText, ScrambleTextPlugin, Flip, useGSAP };
