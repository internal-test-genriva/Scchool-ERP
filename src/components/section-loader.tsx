/**
 * Lightweight inline skeletons for Suspense boundaries.
 *
 * Used INSIDE pages (not at route level — that's `loading.tsx` / PageSpinner).
 * Each section of a page can stream independently — its Suspense fallback uses
 * one of these so the layout doesn't jump when real content arrives.
 *
 * Delayed 150ms via CSS so fast loads never flash a skeleton.
 */

function shimmer(extra = ""): string {
  // Matches the warm panel palette so skeletons feel native, not jarring.
  return `relative overflow-hidden rounded-2xl bg-[#e6dfd3]/40 ${extra} [animation:fade-in_120ms_ease-out_150ms_both] opacity-0
    before:absolute before:inset-0 before:-translate-x-full before:bg-gradient-to-r before:from-transparent before:via-white/60 before:to-transparent before:[animation:shimmer_1.4s_ease-in-out_infinite]`;
}

export function StatCardsSkeleton({ count = 4 }: { count?: number } = {}) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={shimmer("h-[110px]")} />
      ))}
      <style>{`
        @keyframes shimmer { 100% { transform: translateX(100%); } }
        @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
      `}</style>
    </div>
  );
}

export function FilterBarSkeleton() {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className={shimmer("h-10 w-full sm:w-80")} />
      <div className="flex flex-wrap items-center gap-2">
        <div className={shimmer("h-9 w-32")} />
        <div className={shimmer("h-9 w-32")} />
        <div className={shimmer("h-9 w-32")} />
      </div>
      <style>{`
        @keyframes shimmer { 100% { transform: translateX(100%); } }
        @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
      `}</style>
    </div>
  );
}

export function TableSkeleton({ rows = 8 }: { rows?: number } = {}) {
  return (
    <div className="space-y-2">
      <div className={shimmer("h-10")} />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className={shimmer("h-14")} />
      ))}
      <style>{`
        @keyframes shimmer { 100% { transform: translateX(100%); } }
        @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
      `}</style>
    </div>
  );
}

export function ChartSkeleton({ height = 320 }: { height?: number } = {}) {
  return (
    <>
      <div className={shimmer("")} style={{ height }} />
      <style>{`
        @keyframes shimmer { 100% { transform: translateX(100%); } }
        @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
      `}</style>
    </>
  );
}
