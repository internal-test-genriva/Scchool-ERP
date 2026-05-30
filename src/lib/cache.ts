/**
 * Production caching layer for the School ERP.
 *
 * Strategy — SWR semantics on the server, instant invalidation on mutation:
 *   1. Wrap heavy read functions with `cached()` → tags them with a stable
 *      string and serves the same result for `REVALIDATE_SECONDS`.
 *   2. When data changes (create/update/delete inside an action), call
 *      `invalidate(tags)` → the very next request gets fresh data and
 *      re-caches it. Other tags stay warm.
 *
 * Why `unstable_cache` and not React Query / SWR?
 *   • RQ/SWR are client-side. Our pages are Server Components — the server
 *     has to render BEFORE any client cache can dedupe. unstable_cache
 *     lives below the render layer and is shared across all users.
 *   • unstable_cache already implements stale-while-revalidate: when the
 *     time window expires, the next request gets the OLD cached value AND
 *     triggers a fresh fetch in the background. Subsequent requests get
 *     the new value. Exactly the SWR feel.
 *
 * Tag taxonomy — keep them granular but predictable:
 *   "{domain}"                — domain-wide bust ("students", "staff", ...)
 *   "{domain}:list"           — every list query in that domain
 *   "{domain}:detail:{id}"    — a single record's detail page
 *   "{domain}:stats"          — aggregate counters / stat cards
 *
 * Rules:
 *   ❌ Do NOT call cached functions from inside other cached functions —
 *      tag invalidation propagates correctly but composing breaks stale-
 *      while-revalidate. Prefer one cache per "logical query".
 *   ❌ Do NOT call `auth()`, `cookies()`, or `headers()` inside a cached
 *      function. unstable_cache runs outside the request context.
 *   ✅ Per-user data is fine if the user id is in the args (becomes part of
 *      the cache key) — but prefer to NOT cache per-user data unless it's
 *      genuinely hot.
 */
import { unstable_cache, updateTag } from "next/cache";

// ─── Tag dictionary ───────────────────────────────────────────────────────
//
// Centralising tags here means: a typo in a revalidate call becomes a
// type error, not a silent miss. Add new tags to the union — TS will tell
// every call site to update.

export type CacheDomain =
  | "students"
  | "staff"
  | "classes"
  | "sections"
  | "subjects"
  | "departments"
  | "academic-year"
  | "settings"
  | "payroll"
  | "loans"
  | "leave"
  | "attendance"
  | "exam-activity"
  | "mark-entry"
  | "exam-pattern"
  | "type-of-exam"
  | "test"
  | "question-bank"
  | "syllabus"
  | "result-view"
  | "result-config"
  | "events"
  | "holidays"
  | "academic-calendar"
  | "work-diary"
  | "timetable-photo"
  | "homework"
  | "study-material"
  | "live-class"
  | "e-learning"
  | "achievement"
  | "appreciation"
  | "remark"
  | "inquiry"
  | "feedback"
  | "testimonial"
  | "transport"
  | "dashboard";

export type CacheTag =
  | CacheDomain
  | `${CacheDomain}:list`
  | `${CacheDomain}:stats`
  | `${CacheDomain}:detail:${string}`;

/** Default freshness window. Stale-while-revalidate kicks in past this. */
const REVALIDATE_SECONDS = 60;

/**
 * Wrap a server-side read function in the cache.
 *
 * @param keyParts - Stable parts of the cache key. Args to the wrapped fn
 *                   are appended automatically so different filter combos
 *                   get different cache entries.
 * @param tags     - Tags this entry belongs to. Any future invalidate()
 *                   call with one of these tags drops THIS entry.
 * @param fn       - The expensive function (typically a service that hits
 *                   the database).
 * @param options  - Override revalidate seconds if 60s isn't right.
 *
 * @example
 *   export const listStudentsCached = cached(
 *     ["students:list"],
 *     ["students:list", "students"],
 *     listStudents,
 *   );
 */
export function cached<Args extends unknown[], Result>(
  keyParts: string[],
  tags: CacheTag[],
  fn: (...args: Args) => Promise<Result>,
  options: { revalidate?: number } = {},
): (...args: Args) => Promise<Result> {
  return unstable_cache(fn, keyParts, {
    revalidate: options.revalidate ?? REVALIDATE_SECONDS,
    tags,
  });
}

/**
 * Invalidate one or more cache tags. Call this from EVERY mutation action
 * immediately before/after the DB write.
 *
 * Pass the most specific tag(s) you can — invalidating a domain root
 * busts every entry in that domain, which is fine for small domains but
 * wasteful for hot ones.
 *
 * @example
 *   // After updating one student:
 *   invalidate(["students:list", `students:detail:${id}`, "students:stats"]);
 *
 *   // After importing a batch:
 *   invalidate(["students"]);
 */
export function invalidate(tags: CacheTag[]): void {
  // Next 16 split the old `revalidateTag` into two APIs:
  //   - `revalidateTag(tag, profile)` for background re-fetch.
  //   - `updateTag(tag)` for read-your-own-writes inside Server Actions.
  // Cache invalidation from a CRUD action is the latter — the user just
  // submitted a form and expects the next render to show their change.
  for (const tag of tags) updateTag(tag);
}

/**
 * Convenience: invalidate every list + stats variant for a domain at once.
 * Use after bulk operations.
 */
export function invalidateDomain(domain: CacheDomain): void {
  invalidate([domain, `${domain}:list`, `${domain}:stats`]);
}
