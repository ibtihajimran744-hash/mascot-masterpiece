# Zorbi: 7-Day MVP Sprint

Branch: `mvp/7-day-build`

## Outcome for day 7

A pilot-ready core experience, not a full rewrite:
- Real account sessions are the only identity accepted for private student data.
- Student profiles and existing Convex-backed learning flows continue to work.
- AI tutor requests are bounded, server-side and clearly report availability.
- Study groups persist across refreshes; membership is checked on the backend; group messages are private to members.
- A first opportunities feed is included only if a trustworthy source and scope are confirmed.
- Critical user journeys and access boundaries have repeatable tests.

## Day-by-day

### Day 1 — Audit and first vertical slice
- [x] Inspect repository stack, auth hook, demo login, schema, student dashboard, AI tutor and study-group UI.
- [x] Create isolated branch `mvp/7-day-build`.
- [x] Add Convex tables for groups, memberships and messages.
- [x] Add backend queries/mutations for group discovery, creation, joining and member-only messaging.
- [x] Connect study-group UI to Convex instead of local-only mock state.
- [x] Fix AI tutor conditional hook ordering.
- [x] Preserve recent chat context in AI requests.
- [x] Stop returning upstream AI error details to users.
- [x] Require a non-anonymous Convex account for AI usage and bound message count/size.
- [x] Add database-backed write limits for group creation, joining, and messaging.
- [ ] Run code generation, typecheck, lint and tests in the project environment.
- [ ] Verify all generated API types and test unauthenticated / cross-group access.

### Day 2 — Authentication boundary and security pass
- Remove demo-session identity from any path that can access real private data; keep demos clearly separated.
- Audit admin bootstrap, OTP flow, account updates, role changes and sensitive school mutations.
- Add negative tests for missing identity, non-member reads and forged IDs.
- Review AI rate limiting and user-facing upstream error handling.

### Day 3 — AI tutor reliability
- Verify provider configuration and failure states in the deployed Convex environment.
- Persist conversation threads and messages per authenticated user, if time permits after the core security pass.
- Add usage limits that are consistent across server instances and restarts.
- Fix hook-order and loading-state issues; ensure no API secrets or provider diagnostics are exposed.

### Day 4 — Student profile and learning flow
- Verify onboarding/profile writes are owner-scoped.
- Smoke-test quiz start/submit, scoring and XP award paths.
- Ensure refresh/re-login preserves the expected student state.

### Day 5 — Study-group completion
- Test create/join/list/message end-to-end with two accounts.
- Add group ownership/membership UX, loading/error states and limits.
- Verify that a non-member cannot read or post to a group's messages.

### Day 6 — Opportunities MVP
- Confirm the intended audience, opportunity sources and update method.
- Implement a small, curated feed with eligibility, deadline, official source URL and saved status.
- If source quality or access is not ready, ship the feed as an explicitly curated admin-managed list rather than scraping unreliable sources.

### Day 7 — Pilot readiness
- Run build, lint, typecheck and security smoke tests.
- Verify auth, onboarding, AI, groups and opportunities on desktop and mobile.
- Fix launch blockers, document known limitations and prepare a small controlled pilot.

## Acceptance criteria

- No private data is protected only by a frontend route guard.
- A student cannot read another student's private data or message a group they have not joined.
- Demo/localStorage sessions cannot authorize Convex operations.
- Provider secrets stay in server environment variables.
- User-visible failures are generic; sensitive upstream error bodies stay in redacted server logs.
- Core routes pass build and smoke tests.
- No claim of being “unhackable”; only tested controls and remaining risks are documented.

## Current constraints / known gaps

- The repository has a large existing surface area. Do not rebuild modules that already work.
- The current customer demo login stores a demo session in localStorage and the shared auth hook counts it as authenticated. This needs a strict separation from real Convex identity.
- Study-group UI was local-state-only; the new branch replaces that with Convex-backed operations.
- AI chat has an in-memory per-instance rate limiter and returns part of an upstream error response. Review and harden this.
- The repository has no `test` script in `package.json` as currently inspected. Confirm test setup and add a runnable security smoke-test path.
- Code changes are on the feature branch only. No production deployment is performed by this plan.
