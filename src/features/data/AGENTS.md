# AGENTS.md — `src/features/data` (shared data & state layer)

**Purpose:** The single typed data-access + UI-filter layer every feature module consumes. Components NEVER call `supabase` directly — they use these hooks. This file is the contract; read it instead of the source.

> Hard rule: **every query and mutation is workspace-scoped.** Reads filter by `workspace_id`; writes set it. The hooks read it for you via `useWorkspaceId()` — pass only entity fields.

---

## Files

| File | Responsibility |
|---|---|
| `queries/platforms.ts` | CRUD fns for `platforms` |
| `queries/ideas.ts` | CRUD fns for `ideas` (`platform_id` nullable = "Multiple") |
| `queries/plannerPosts.ts` | CRUD fns for `planner_posts` + **pure logic** (`derivePostMonth`, `resolvePlatformId`, `buildPlannerInsert`, `buildPlannerUpdate`) + promote/demote |
| `queries/followers.ts` | reads + upserts for `follower_targets` & `followers_tracking` |
| `hooks/usePlatforms.ts` | React Query hooks for platforms |
| `hooks/useIdeas.ts` | React Query hooks for ideas |
| `hooks/usePlannerPosts.ts` | React Query hooks for planner posts + promote/demote |
| `hooks/useFollowers.ts` | React Query hooks for followers (year-scoped) |
| `useDebouncedMutation.ts` | 1000ms debounced-write primitive (Planner inline edits) |
| `useRealtimeSync.ts` | Realtime → React Query cache invalidation |
| `../../stores/filterStore.ts` | Zustand UI filter store (year/month/platform/metrics) |

---

## Hook signatures, return shape & cache keys

| Hook | Signature | Returns | Cache key |
|---|---|---|---|
| `usePlatforms` | `() => UseQueryResult<Platform[]>` | platform list | `['platforms', wsId]` |
| `useAddPlatform` | `() => Mutation<Platform, Error, string>` | `mutate(name)` | invalidates `['platforms', wsId]` |
| `useDeletePlatform` | `() => Mutation<void, Error, string>` | `mutate(id)` (server cascade) | invalidates platforms + ideas + plannerPosts + followers |
| `useIdeas` | `() => UseQueryResult<Idea[]>` | idea list | `['ideas', wsId]` |
| `useAddIdea` | `() => Mutation<Idea, Error, AddIdeaInput>` | `mutate({theme, platform_id, reference_url, notes})` | invalidates `['ideas', wsId]` |
| `useUpdateIdea` | `() => Mutation<Idea, Error, {id, patch}>` | `mutate({id, patch})` | invalidates `['ideas', wsId]` |
| `useDeleteIdea` | `() => Mutation<void, Error, string>` | `mutate(id)` | invalidates `['ideas', wsId]` |
| `usePlannerPosts` | `() => UseQueryResult<PlannerPost[]>` | **ALL** posts for the workspace (filter locally) | `['plannerPosts', wsId]` |
| `useAddPlannerPost` | `() => Mutation<PlannerPost, Error, AddPlannerPostInput>` | `mutate(input)` (derives `post_month`) | invalidates `['plannerPosts', wsId]` |
| `useUpdatePlannerPost` | `() => Mutation<PlannerPost, Error, {id, patch}>` | `mutate({id, patch})` (re-derives `post_month` if `post_date` present) | invalidates `['plannerPosts', wsId]` |
| `useDeletePlannerPost` | `() => Mutation<void, Error, string>` | `mutate(id)` | invalidates `['plannerPosts', wsId]` |
| `usePromoteIdea` | `() => Mutation<PlannerPost, Error, {idea, platforms, options}>` | `mutate({idea, platforms, options:{post_date, status?, goal?}})` | invalidates `['plannerPosts', wsId]` + `['ideas', wsId]` |
| `useDemotePost` | `() => Mutation<Idea, Error, PlannerPost>` | `mutate(post)` | invalidates `['plannerPosts', wsId]` + `['ideas', wsId]` |
| `useFollowers` | `(year: number) => { targets, tracking, isLoading }` | bundled queries | `['followers','targets',wsId,year]` + `['followers','tracking',wsId,year]` |
| `useSetTarget` | `() => Mutation<FollowerTarget, Error, {platformId, year, target}>` | upsert yearly target | invalidates `['followers','targets',wsId,year]` |
| `useSetMonthlyActual` | `() => Mutation<FollowerTracking, Error, {platformId, year, month, actual}>` | upsert monthly actual | invalidates `['followers','tracking',wsId,year]` |

Cache-key helpers are exported (`platformsKey`, `ideasKey`, `plannerPostsKey`, `followerTargetsKey`, `followerTrackingKey`) — use them, don't hand-write keys.

`Mutation<…>` = `@tanstack/react-query` `UseMutationResult`. Call `.mutate(args)` / `.mutateAsync(args)`.

---

## Query functions (call from hooks, or directly in non-React code)

| Function | Signature |
|---|---|
| `listPlatforms` | `(wsId) => Promise<Platform[]>` |
| `addPlatform` | `(wsId, name) => Promise<Platform>` |
| `deletePlatform` | `(id) => Promise<void>` (server cascade) |
| `listIdeas` | `(wsId) => Promise<Idea[]>` |
| `addIdea` | `(wsId, {theme, platform_id, reference_url, notes}) => Promise<Idea>` |
| `updateIdea` | `(id, patch) => Promise<Idea>` |
| `deleteIdea` | `(id) => Promise<void>` |
| `listPlannerPosts` | `(wsId) => Promise<PlannerPost[]>` |
| `addPlannerPost` | `(wsId, AddPlannerPostInput) => Promise<PlannerPost>` (derives `post_month`) |
| `updatePlannerPost` | `(id, patch) => Promise<PlannerPost>` (re-derives `post_month` if `post_date` present) |
| `deletePlannerPost` | `(id) => Promise<void>` |
| `promoteIdeaToPost` | `(wsId, idea, platforms, {post_date, status?, goal?}) => Promise<PlannerPost>` |
| `demotePostToIdea` | `(wsId, post) => Promise<Idea>` |
| `listTargets` | `(wsId, year) => Promise<FollowerTarget[]>` |
| `listTracking` | `(wsId, year) => Promise<FollowerTracking[]>` |
| `setTarget` | `(wsId, platformId, year, target) => Promise<FollowerTarget>` (upsert on `workspace_id,platform_id,year`) |
| `setMonthlyActual` | `(wsId, platformId, year, month, actual) => Promise<FollowerTracking>` (upsert on `workspace_id,platform_id,year,month`) |

### Pure logic (exported, unit-tested, no DB)

| Function | Signature | Contract |
|---|---|---|
| `derivePostMonth` | `(postDate: string) => string` | Month name from `MONTHS` by the date's month component. Parses `YYYY-MM` directly (no timezone drift). `'2026-03-14' → 'March'`. Throws on an out-of-range month. |
| `resolvePlatformId` | `(ideaPlatformId: string \| null, platforms: {id}[]) => string` | `null` ("Multiple") → `platforms[0].id`; non-null passes through. Throws if `null` and `platforms` is empty. |
| `buildPlannerInsert` | `(wsId, AddPlannerPostInput) => TablesInsert<'planner_posts'>` | Sets `workspace_id`, derives `post_month`. |
| `buildPlannerUpdate` | `(patch) => TablesUpdate<'planner_posts'>` | Re-derives `post_month` only when `post_date` is in the patch. |

---

## Promote / demote (two-step, best-effort compensation)

Supabase has no client transaction, so these run insert-then-delete:

- `promoteIdeaToPost`: **insert post** (resolve `Multiple` → first platform) **then delete idea**. If the delete fails, the inserted post is rolled back and the error re-thrown.
- `demotePostToIdea`: **insert idea then delete post**. If the delete fails, the inserted idea is rolled back and the error re-thrown.

**ORPHAN RISK:** if the compensating delete ALSO fails, an extra row remains (workspace-local, RLS-protected). Accepted for the prototype; a server-side RPC would make it atomic later.

---

## Debounce contract — `useDebouncedMutation`

```ts
const { value, setValue, flush } = useDebouncedMutation<T>(persist, delayMs = 1000)
```

- `setValue(next)` updates `value` immediately (optimistic) and (re)schedules `persist` after `delayMs` of no further calls.
- Rapid `setValue` calls **collapse to a single `persist` with the LATEST value**.
- `flush()` persists the latest value now and cancels the pending timer.
- The timer is cleared on unmount (no auto-persist on unmount).
- Initial `value` is `undefined` until the first `setValue` — seed it from your row state.

Used by Planner cells (R9, 1000ms). Tested with `vi.useFakeTimers`.

---

## Realtime contract — `useRealtimeSync`

`useRealtimeSync()` — mount ONCE in the authed tree. Opens one channel `workspace:<wsId>`, subscribes to `postgres_changes` (`event: '*'`) on `platforms`, `ideas`, `planner_posts`, `follower_targets`, `followers_tracking`, each filtered `workspace_id=eq.<wsId>`. On any change it invalidates the matching React Query key (followers invalidate the year-agnostic prefix `['followers','targets'|'tracking', wsId]`). Resilient: channel/subscribe errors are swallowed (degrade to manual refetch, never crash). Channel removed on unmount / workspace change.

---

## Filter store — `useFilterStore` (`src/stores/filterStore.ts`)

```ts
{ year, month, platform, activeMetrics,
  setYear, setMonth, setPlatform, toggleMetric }
```

Defaults: `year '2026'`, `month 'Full Year'`, `platform 'All'`, `activeMetrics ['engagement']`.
**Invariant:** `toggleMetric` keeps ≥1 metric active — it refuses to remove the last one.

---

## Test entry points

| Test | Covers |
|---|---|
| `queries/plannerPosts.test.ts` | `derivePostMonth` (boundaries/TZ), `resolvePlatformId`, `buildPlannerInsert/Update`, `addPlannerPost` payload (mocked supabase) |
| `useDebouncedMutation.test.ts` | immediate value, single persist after idle, rapid-collapse, flush, unmount cleanup (fake timers) |
| `../../stores/filterStore.test.ts` | defaults, setters, toggle add/remove, last-metric invariant |
| `data.integration.test.ts` | `describe.skipIf(!SUPABASE_TEST_URL)` — planner post round-trip + derived `post_month` (needs `SUPABASE_TEST_URL` + `SUPABASE_TEST_PUBLISHABLE_KEY`) |
