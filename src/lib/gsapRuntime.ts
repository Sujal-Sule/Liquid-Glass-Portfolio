let refreshFn: (() => void) | null = null;
let updateFn: (() => void) | null = null;
let getTriggerByIdFn: ((id: string) => { start: number } | undefined) | null = null;
let forceRefreshAllFn: (() => void) | null = null;

export function registerGsapRuntime(hooks: {
  refresh: () => void;
  update: () => void;
  getById: (id: string) => { start: number } | undefined;
  forceRefreshAll: () => void;
}): void {
  refreshFn = hooks.refresh;
  updateFn = hooks.update;
  getTriggerByIdFn = hooks.getById;
  forceRefreshAllFn = hooks.forceRefreshAll;
}

export function requestScrollTriggerRefresh(): void {
  refreshFn?.();
}

export function notifyScrollTriggerUpdate(): void {
  updateFn?.();
}

export function getLoadedScrollTriggerById(id: string): { start: number } | undefined {
  return getTriggerByIdFn?.(id);
}

export function refreshAllLoadedScrollTriggers(): void {
  forceRefreshAllFn?.();
}
