/**
 * PageSpinner — minimal loading indicator used by every route's `loading.tsx`.
 *
 * Replaces the previous wireframe-skeleton screens. The spinner is delayed
 * 150 ms via CSS so fast page loads never show it (avoids the "flash of
 * loader" that makes the app feel slower than it is).
 */
export function PageSpinner({ label }: { label?: string } = {}) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 [animation:fade-in_120ms_ease-out_150ms_both] opacity-0">
      <span
        className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-[#e6dfd3] border-t-[#e85002]"
        aria-hidden
      />
      <span className="text-[11px] uppercase tracking-[0.18em] text-[#6e655c]">
        {label ?? "Loading"}
      </span>
      <style>{`
        @keyframes fade-in {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
      `}</style>
    </div>
  );
}

export default PageSpinner;
