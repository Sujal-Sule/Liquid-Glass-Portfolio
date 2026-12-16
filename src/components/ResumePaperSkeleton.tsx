export default function ResumePaperSkeleton() {
  return (
    <div
      data-cursor-surface="light"
      role="status"
      aria-busy="true"
      className="w-full aspect-[1/1.414] rounded-xl bg-white p-6 sm:p-8 md:p-10 shadow-[0_8px_30px_rgba(0,0,0,0.35)] border border-neutral-200/80 overflow-hidden select-none"
    >
      <span className="sr-only">Loading résumé preview</span>
      <div className="animate-pulse space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-neutral-200">
          <div className="space-y-2.5">
            <div className="h-6 w-44 rounded bg-neutral-200/85" />
            <div className="h-3.5 w-36 rounded bg-neutral-200/65" />
          </div>
          <div className="space-y-2 sm:items-end flex flex-col">
            <div className="h-3 w-52 rounded bg-neutral-200/70" />
            <div className="h-3 w-44 rounded bg-neutral-200/60" />
          </div>
        </div>

        <div className="space-y-2">
          <div className="h-3 w-24 rounded bg-neutral-200/85" />
          <div className="h-2.5 w-full rounded bg-neutral-100" />
          <div className="h-2.5 w-[92%] rounded bg-neutral-100" />
          <div className="h-2.5 w-[76%] rounded bg-neutral-100" />
        </div>

        <div className="space-y-3">
          <div className="h-3 w-28 rounded bg-neutral-200/85" />
          <div className="space-y-2">
            <div className="flex justify-between gap-4">
              <div className="h-3 w-48 rounded bg-neutral-200/75" />
              <div className="h-3 w-20 rounded bg-neutral-200/60" />
            </div>
            <div className="h-2.5 w-[94%] rounded bg-neutral-100" />
            <div className="h-2.5 w-[85%] rounded bg-neutral-100" />
          </div>
        </div>

        <div className="space-y-3">
          <div className="h-3 w-32 rounded bg-neutral-200/85" />
          <div className="space-y-2">
            <div className="h-3 w-56 rounded bg-neutral-200/75" />
            <div className="h-2.5 w-full rounded bg-neutral-100" />
            <div className="h-2.5 w-[88%] rounded bg-neutral-100" />
          </div>
          <div className="space-y-2 pt-1">
            <div className="h-3 w-52 rounded bg-neutral-200/75" />
            <div className="h-2.5 w-[95%] rounded bg-neutral-100" />
            <div className="h-2.5 w-[82%] rounded bg-neutral-100" />
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="h-3 w-24 rounded bg-neutral-200/85" />
          <div className="flex flex-wrap gap-2">
            <div className="h-4 w-16 rounded bg-neutral-100" />
            <div className="h-4 w-20 rounded bg-neutral-100" />
            <div className="h-4 w-14 rounded bg-neutral-100" />
            <div className="h-4 w-24 rounded bg-neutral-100" />
            <div className="h-4 w-18 rounded bg-neutral-100" />
          </div>
        </div>
      </div>
    </div>
  );
}
