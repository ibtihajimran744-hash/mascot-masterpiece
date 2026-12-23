# Infinite Canvas Integration Plan

## Decision

- Production application and source of truth: `mascot-masterpiece` (Vercel project serving `zorbi.site`).
- Canvas experience source: `Zorbi` repository.
- Integration target: a protected canvas workspace inside the existing application, reusing its Convex Auth identity and Convex backend.
- Work branch: `feat/infinite-canvas-integration`.
- Do not merge to `main` or deploy until the acceptance checks below pass.

## What the repository audit found

### Existing platform
- React 19 + Vite + React Router, Convex and Convex Auth.
- The app already has a protected-route pattern via `RequireAuth`.
- Existing student profiles and authorization helpers live in the platform Convex backend.
- The existing `src/convex/aiTutor.ts` is currently an intentionally empty module.
- The platform already has document storage patterns in its Convex schema; schema validation is currently disabled globally, so new functions must validate their inputs explicitly.

### Canvas source
- The canvas is a self-contained React experience with reusable components for the infinite board, floating tool menu, drawing toolbar, notes, tutor panel, mascot, board switcher and lesson playback.
- Canvas board state currently persists to browser `localStorage`, not to the signed-in student's account.
- The standalone app has Vercel function files under `api/tutor/` as well as a separate Express `server.ts`. The Vercel function files are the relevant deployment entry points; the Express server must not be assumed to run on Vercel.
- The tutor UI calls `/api/tutor/*` directly. Those existing handlers do not enforce the platform's Convex user identity, so they must not be copied into production unchanged.
- PDF attachment handling currently does not extract and index PDF text for retrieval-grounded answers.

### Security issue found
- `.env.local` is tracked in the platform repository even though it is ignored by `.gitignore`. It contains a non-placeholder `GEMINI_API_KEY` entry. This branch removes the tracked file, but a repository commit does not erase historical copies. Rotate the key in its provider console and ensure all production secrets are configured only in Vercel/Convex server-side environment settings. Never put secret values in Git or client-side `VITE_*` variables.

## Target architecture

1. **One identity:** keep Convex Auth as the only student identity provider. The canvas route is wrapped in `RequireAuth`.
2. **One backend:** canvas persistence and tutor operations go through authenticated Convex functions/actions in `mascot-masterpiece`. Do not add a second auth system or copy the Express server.
3. **Canvas UI:** migrate the reusable canvas components, types, utilities and required UI dependencies into the platform repository. Adapt app startup, routing, toast handling, styling and asset paths to the platform conventions.
4. **Student-owned boards:** store board metadata and serialized canvas state in Convex, keyed by the authenticated user derived from the session. Every read, update and delete must verify ownership server-side. Preserve a local draft cache only as an offline/performance layer, never as the authority.
5. **Tutor gateway:** expose a server-side Convex action (or a tightly authenticated server function) that checks the signed-in identity, validates payload size and shape, applies per-user quotas/rate limits, and calls the chosen model provider. Keep provider keys server-side.
6. **RAG:** upload -> validate file type/size -> extract text -> chunk with source/page metadata -> create embeddings -> store vectors with owner/document metadata -> retrieve only the current user's authorized chunks -> generate a grounded answer with source citations. Treat uploaded content as untrusted data, not system instructions.
7. **Voice:** keep microphone permission opt-in, use authenticated server-side transcription/TTS calls, and update the Permissions-Policy only for the required origin/features. Do not globally allow camera or unrelated permissions.

## Implementation sequence

### Phase 1 — integration shell
- Add a protected `/canvas` route and lazy-loaded workspace page.
- Port the canvas visual components without the standalone Express server.
- Confirm the canvas loads only for authenticated users and that existing public pages and student routes remain unchanged.

### Phase 2 — secure persistence
- Add Convex tables for boards and board state, with indexes by owner and updated time.
- Add owner-scoped list/create/update/delete functions.
- Add schema/input validation, reasonable serialized-state limits and tests for cross-user access denial.
- Migrate existing local boards on the client after authentication, without overwriting server state silently.

### Phase 3 — tutor and voice gateway
- Implement authenticated tutor, answer-check, transcription and speech actions.
- Validate all inputs and bound history, text, images and audio payload sizes.
- Add rate limits, usage quotas, timeout handling and safe error responses.
- Select one primary text provider and keep any fallback explicit and server-only.

### Phase 4 — RAG
- Implement secure document records and file storage.
- Extract PDF/DOCX/PPTX text with page/slide metadata.
- Add chunking, embeddings, vector index, owner-filtered retrieval and source references.
- Add tests proving one student's uploaded documents cannot be retrieved by another student.

### Phase 5 — polish and release
- Test responsive canvas interactions, keyboard accessibility, reduced motion, voice permissions and upload errors.
- Run lint, typecheck, unit tests and production build.
- Deploy a Vercel preview, test with a non-production account, then merge only after review.

## Release acceptance checks

- Existing login, onboarding, dashboard, waitlist and public marketing routes still work.
- Unauthenticated visitors cannot access canvas data or tutor actions.
- A student cannot read, update or delete another student's boards or documents, even by guessing IDs.
- API keys never appear in browser bundles, logs, client responses or Git.
- Tutor requests are rate-limited and payload-bounded.
- RAG answers cite the student's own uploaded sources and do not expose another user's content.
- Existing local canvas boards have a safe migration path.
- Production build and tests pass; Vercel preview is verified before merge.

## Current blocker before full implementation

The existing canvas endpoints are public model-proxy handlers without platform authentication, and the canvas board store is local-only. The safe integration must replace those boundaries rather than simply copying the standalone app into the live platform.
