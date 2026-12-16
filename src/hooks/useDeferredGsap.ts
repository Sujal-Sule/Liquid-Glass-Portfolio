import { useEffect, useRef, type DependencyList, type RefObject } from 'react';

export type GsapSetupModule = typeof import('../lib/gsapSetup');

let gsapSetupPromise: Promise<GsapSetupModule> | null = null;

export function loadGsapSetup(): Promise<GsapSetupModule> {
  if (!gsapSetupPromise) {
    gsapSetupPromise = import('../lib/gsapSetup');
  }
  return gsapSetupPromise;
}

export function useDeferredGsap(
  enabled: boolean,
  setup: (mods: GsapSetupModule) => void | (() => void),
  scopeRef?: RefObject<HTMLElement | null>,
  deps: DependencyList = [],
): void {
  const setupRef = useRef(setup);
  setupRef.current = setup;

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;
    let ctx: { revert: () => void } | null = null;
    let extraCleanup: (() => void) | void;

    void loadGsapSetup().then((mods) => {
      if (cancelled) return;
      mods.scheduleChunkedWork(() => {
        if (cancelled) return;
        ctx = mods.gsap.context(() => {
          extraCleanup = setupRef.current(mods);
        }, scopeRef?.current ?? undefined);
      }, () => cancelled);
    });

    return () => {
      cancelled = true;
      if (typeof extraCleanup === 'function') {
        extraCleanup();
      }
      ctx?.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps]);
}
