export type PrewarmSectionId = 'archives' | 'hackathons' | 'contact';

const forceMountedSections = new Set<PrewarmSectionId>();
const listeners = new Map<PrewarmSectionId, Set<() => void>>();

let contactOrbPromise: Promise<unknown> | null = null;
let projectsOverlayPromise: Promise<unknown> | null = null;
let idlePreloadScheduled = false;

export function preloadContactOrbChunk(): Promise<unknown> {
  if (!contactOrbPromise) {
    contactOrbPromise = import('../components/ContactLiquidOrb');
  }
  return contactOrbPromise;
}

export function preloadProjectsOverlayChunk(): Promise<unknown> {
  if (!projectsOverlayPromise) {
    projectsOverlayPromise = import('../components/ProjectsWebGLOverlay');
  }
  return projectsOverlayPromise;
}

export function forceMountSection(id: PrewarmSectionId): void {
  if (id === 'contact') {
    void preloadContactOrbChunk();
  } else if (id === 'archives') {
    void preloadProjectsOverlayChunk();
  }

  if (forceMountedSections.has(id)) return;
  forceMountedSections.add(id);

  const set = listeners.get(id);
  if (set) {
    set.forEach((cb) => cb());
  }
}

export function isSectionForceMounted(id: PrewarmSectionId): boolean {
  return forceMountedSections.has(id);
}

export function subscribeForceMount(id: PrewarmSectionId, cb: () => void): () => void {
  if (forceMountedSections.has(id)) {
    cb();
  }
  let set = listeners.get(id);
  if (!set) {
    set = new Set();
    listeners.set(id, set);
  }
  set.add(cb);
  return () => {
    set?.delete(cb);
  };
}

export function scheduleIdle3DPreload(): void {
  if (idlePreloadScheduled || typeof window === 'undefined') return;
  idlePreloadScheduled = true;

  const run = () => {
    void preloadProjectsOverlayChunk();
    void preloadContactOrbChunk();
  };

  window.setTimeout(() => {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(run, { timeout: 2200 });
    } else {
      run();
    }
  }, 1200);
}
