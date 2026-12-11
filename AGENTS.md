# figma-make-app

React + Vite + Tailwind CSS project running inside Figma Make.

## Development Server

A Vite development server is **already running** on `$PORT` (default 8443). You don't need to start it manually.

- Preview URL: The user can access the running app through the preview panel
- Hot reload: Changes to source files are reflected immediately

## Project Structure

This is the canonical project structure. Start with task-relevant files below. Only follow imports or inspect other files when required, when a documented path is missing, or when the repository contradicts this guide.

- `src/main.tsx` - React entrypoint; renders the IGNO intro page by default, or the design system guidebook when the URL has `?guide`. Each view is lazy-loaded so only its own global CSS enters the document. In production builds outside GitHub Pages it also loads Vercel Web Analytics (`@vercel/analytics`), in the top window only
- `src/site/Site.tsx` - Intro page: mounts the original static markup (`src/site/intro.html`, styles `src/site/intro.css`, behaviour `src/site/intro.js`) plus the guidebook overlay
- `src/site/Site.tsx` portals the theme switch into the `#themeSlot` span of `intro.html` after `initIntro()`. `src/site/dark.css` is the intro's dark mode, imported last
- Intro hero (`intro.html`, `intro.css`): the intro's hero is the flat IGNO logo, no 3D. On load it draws itself (stair outline, steps, portal ring, disc, wordmark); the hero is pinned while it scrolls by and `intro.js` writes `--hero-p` (progress) and `--z` (eased zoom), so the mark zooms into its portal, the `.hero-portal` ink fills the screen and the line types in. `intro.js` also splits `[data-split]` headings into `.w`/`.ch` spans that rise in character by character. `src/site/glass.css` is the intro's glass and light layer, imported last in `Site.tsx`
- `src/site/scene/heroScene.ts` - Three.js IGNO planet drawn from the logo (ink globe, portal ring, three steps; dark mode flips ink and paper) for the guidebook cover and the workstation's track picker (lazy-loaded); the intro no longer uses it
- `src/workstation/glass.css` - Workstation glass and light layer (loaded after `workstation.css` in `entry.tsx`); `src/workstation/dark.css` is its dark mode, loaded last
- `src/components/ThemeToggle.tsx` - The dark-mode switch every view shows, a plain CSS switch (`theme-toggle.css`)
- `src/theme.ts` - The one light/dark theme for every view: `data-theme` and `color-scheme` on `<html>`, stored in localStorage `igno-theme` (follows the system until the user picks), synced across the intro and its iframes by the `storage` event. `index.html` applies it before first paint. `src/components/ThemeToggle.tsx` is the switch every view shows (intro top bar, guidebook nav, workstation header)
- `src/lightField.ts` - Pointer light for the guidebook and the workstation (live mode follows React views): `[data-lit]` highlight, `[data-tilt]` 3D tilt, `[data-spot]` spotlight (the intro runs the same logic in `intro.js`)
- `src/site/GuidebookOverlay.tsx` - Full-screen layer that opens the guidebook in an iframe (`?guide`) whenever the URL hash is `#design-system`; overlay styles live in `src/site/site.css`
- `src/guidebook.tsx` - Guidebook entry; loads `src/App.tsx` and `src/index.css`
- `src/App.tsx` - Design system guidebook component
- `src/index.css` - Guidebook CSS and Tailwind CSS v4 import (guidebook view only); `src/guidebook-dark.css` is its dark mode. `src/guide/DarkModeSpec.tsx` is the guidebook's 3.5 Dark mode block
- `src/workstation/services/supabaseConfig.ts` - The Supabase project the page uses: project URL, publishable key and the `igno-workday` function URL, with IGNO's public values as defaults so every host (GitHub Pages, Vercel, local) builds without `VITE_*` settings. `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` override them; `VITE_SUPABASE_FUNCTION_URL` is read only for its project
- `src/workstation/services/auth.ts` - Account sign-up/login on Supabase Auth (REST, publishable key only); session in localStorage or sessionStorage. `useAccount.ts` is the React hook. UI: an account card above the onboarding pass opens `components/AccountDialog.tsx` (forms in `AccountForms.tsx`) and `components/AccountSheets.tsx` (logout, new password)
- Workday backend: `supabase/functions/igno-workday/` (Edge Function: routes in `index.ts`, AI calls in `ai.ts`) keeps every workday in the `ws_*` tables (`supabase/migrations/`). It verifies the caller's JWT, records the process log, grades by rule, asks the AI for feedback text only and issues certificates. The page (`src/workstation/services/api.ts`) only sends what the candidate did and shows the state it gets back; guests use Supabase anonymous sign-in (`ensureGuestToken` in `auth.ts`). There is no browser-side AI path or API key
- `supabase/functions/_shared/` - Code shared by the page and the function, one copy only: tracks (`scenarios.ts`, `salesData.ts`, `adminTracks.ts`, `types.ts`), levels and the exam (`levels.ts`, `entranceExam.ts`), the workday clock (`workday.ts`), grading (`grading.ts`: verdict, scores, XP and badges are decided here by fixed rules, never by the AI) and prompts (`prompts.ts`: candidate text is fenced as data, schemas carry no verdict or score). The page imports it through the `@shared` alias; `src/workstation/data/*.ts` and `src/workstation/types/simulation.ts` re-export it. Tests: `npm run test:functions` (Deno)
- Difficulty and skipping: the candidate picks the pass line (`easy` / `normal` / `hard`, `ws_sessions.difficulty`, changed through `session/action` `set-difficulty`). `getPassRules` in `levels.ts` turns level + difficulty into the pass line for the grader and the page alike; it moves only what counts as a pass, never how the competency scores are worked out. The difficulty also changes the task itself: `taskForDifficulty` in `_shared/taskDifficulty.ts` (hand-written content per task in `TASK_DIFFICULTY_CONTENT`) gives 쉬움 three steps to work in (`DifficultyGuideCard`) and takes one trap option out where two remain, and gives 어려움 one more condition, graded like the others; the page then hides the level tip, the numeric formula, the calculator, the live margin mark and the sales tables' marks and cleaned views (`SalesDataSandbox` `bare`). `igno-workday` maps every task through it with the session's difficulty in `loadRecords`, and the page does the same in `WorkstationApp`, so both grade and show the same task. A new task needs an entry there (`taskDifficulty.test.ts` checks every task has one) After a REVISE the candidate may skip the task (`task/skip`, `ws_skips`): it closes with its last submission's grading, which then counts on the certificate, earns no XP, opens the next task like a pass and brings back the lead's advice (`skipAdviceFacts` / `finaliseSkipAdvice` in `prompts.ts`: facts by rule, AI writes the coaching words only). UI: `components/SkipAndDifficulty.tsx`
- 경영·사무 family: `supabase/functions/_shared/adminTracks.ts` holds its four tracks (`admin-finance` 재무·회계, `admin-fpa` 경영기획·FP&A, `admin-hr` 인사·급여, `admin-ga` 총무·법무지원), built strictly from the 경영/사무 실무 매뉴얼, with their option ratings, level hints, LV.3/LV.4 missions, entrance exams and certificate metrics (`computeAdminCertificateMetrics`). `scenarios.ts`, `levels.ts`, `entranceExam.ts` and `grading.ts` spread them in. They run on the sales machinery (`category: 'admin'`, `salesConfig`; every non-design track is a data track) with two extra inputs: `sandboxType: 'audit'` shows a raw `auditTable` to pick row IDs from (graded against `groundTruthTargetIds`, the page never marks the answers), and `inputMode: 'numeric'` asks for one figure (`numericInput`: expected value and tolerance, fixed across difficulty; the grader reveals the expected figure only once it passes). Migration `20261210000100_admin_tracks.sql` widens `ws_sessions_track_id_check` to the nine track ids. `adminTracks.test.ts` recomputes every figure from the task's own table. Each track runs at its own company (MOSAIC Commerce, QUILL Software, OAKRIDGE Foods, MERIDIAN Trading). Lead and brief pictures are `public/images/lead-admin-*.jpg` and `brief-admin-*-ref.jpg` (rendered illustrations, a different scene per track, with no task data on them)
- Glossary: `src/workstation/data/glossary.ts` holds the plain-Korean meanings of the work terms the tasks use (BLUF, CMYK, 도련, ROI, 마진율…). `components/Glossary.tsx` underlines a term's first appearance in each text block (`GlossaryText`), shows its meaning on hover or click (portaled popover; inside a button or label it never triggers the control) and lists a task's terms under the brief (`GlossaryList`). Add an entry there and every brief, option, review and exam question picks it up
- Track difficulty and time: `src/workstation/data/trackGuide.ts` gives each track a plain description of the job and one example from its workday (`about`, `example`: what the sub-role cards show, for someone who has never done the job), a tier (입문/중급/심화) and its demands (용어/계산/글쓰기), written by hand, and works out the minutes from the track's own tasks (reading length, calculations, twist). `components/TrackGuide.tsx` shows them on the job-family cards, the track cards and the employee pass, where 난이도 and 스케줄 (task-by-task timeline) are each folded to one line until pressed
- `src/workstation/components/JobFamilyView.tsx` - First step of clocking in: the job family (디자인 / 영업 · 영업관리 / 경영 · 사무), in the same card slider as the sub-roles (`CardSlider` `wide`: narrower cards on a full-width row). `OnboardingView.tsx` then offers only that family's sub-roles, easiest first (`tracksOf` sorts by tier, then minutes), in a sideways card slider (`components/CardSlider.tsx`: scroll-snap row, dots and arrows for the positions it can rest at, arrow keys between cards), and the employee pass
- `src/workstation/components/VerifyCertificateView.tsx` - Public certificate check at `?verify=CODE` (routed to the workstation by `src/main.tsx`)
- `src/workstation/data/legal.ts` - Sign-up agreements (terms, privacy consent, age, security notice, marketing). Bump `AGREEMENT_VERSION` when the text changes
- `public/favicon.svg` - Source of the tab icon (IGNO symbol, no wordmark); `public/favicon.png` (192px) and `public/apple-touch-icon.png` (180px) are rendered from it
- `index.html` - Vite HTML shell containing the `#root` element, the Google Fonts link, and loading `src/main.tsx`
- `package.json` - Project dependencies and the Vite build, development, preview, and formatting scripts
- `vite.config.ts` - Vite configuration with React, Tailwind CSS v4, and Figma Make plugins plus the `@` alias for `src`
- `.mise.toml` - Toolchain versions for Node.js and pnpm

## Dependencies

- Runtime: React 19 and React DOM 19
- Styling: Tailwind CSS v4 with the `@tailwindcss/vite` plugin
- Build tooling: Vite 8, TypeScript 5.7, and `@vitejs/plugin-react`
- Formatting: oxfmt

## Styling

This project uses **Tailwind CSS v4** through the `@tailwindcss/vite` plugin configured in `vite.config.ts`. `src/index.css` imports Tailwind with `@import 'tailwindcss';`. Use Tailwind utility classes directly in JSX and put global CSS or Tailwind v4 theme customization in `src/index.css`. This scaffold does not need a Tailwind config file or PostCSS config.

`src/main.tsx` imports `src/index.css`, so global font wiring belongs in `src/index.css`. Keep CSS `@import` statements first, then add any `@font-face` rules and font-family defaults there.

Tailwind emits utility classes in `@layer utilities`, and CSS outside any cascade layer overrides every layer regardless of specificity. Put global element styles, such as resets and defaults for `body`, headings, `button`, or `input`, inside `@layer base { ... }` so utility classes on those elements still apply. Tailwind's Preflight already applies `box-sizing: border-box`, removes default margins, and sets `font: inherit` on form controls, so do not repeat those rules.

## Theme and glass

- Dark mode flips the palette tokens rather than adding new colours: `--ivory` becomes the dark paper (#121110) and `--charcoal` the light ink (#f1ece3), neutrals and glass tokens follow, and functional colours switch to their light versions on dark. Each view's `dark.css` holds the values; scope a rule with `[data-theme='dark']`, or use Tailwind's `dark:` variant (it follows `data-theme`).
- Brand specimens (colour swatches, logo stages) and dark islands (dark chapters, the intro's dark sections) re-scope the light values so they keep their real colours.
- Glass is CSS glassmorphism: the `.glass` classes (frosted `backdrop-filter`, a light edge and a soft shadow) in each view's `glass.css`, with a solid fallback where `backdrop-filter` is unsupported. Do not bring back a WebGL glass kit: its glass buttons melted into each other and its card glass kept stale pictures of the page after a modal closed.
- The intro's CSS is plain and unlayered.

## Supabase security rules

Follow these for every Supabase change (tables, Edge Functions, auth):

1. Every new table gets RLS enabled in the same migration, with `auth.uid()`-based policies for SELECT, INSERT, UPDATE and DELETE written alongside it.
2. Never use the `service_role` key in client code or in any public environment variable (`VITE_*`, the Pages workflow). The browser only ever gets the publishable key.
3. In servers and Edge Functions, never trust a `user_id` sent by the client. Verify the session with `supabase.auth.getUser()` (the caller's JWT) and use the id it returns.
4. Sensitive columns such as `role`, `is_admin`, points or payment status must not be writable by the client: leave them out of UPDATE/INSERT policies (or guard them with a trigger/column privileges) and change them only from trusted server code. Do not store such values in `user_metadata`, which users can edit themselves.
5. Never commit or expose API keys or secrets (Gemini, Anthropic, Supabase secret/service keys, tokens). They live only in Supabase Edge Function secrets or a local `.env` (git-ignored). `VITE_*` variables end up in the public bundle, so only the publishable key and public URLs may use that prefix. The repository is public: a leaked key must be revoked and rotated, not just deleted from the code.

Current state: the `ws_*` tables (`ws_sessions`, `ws_events`, `ws_submissions`, `ws_messages`, `ws_skips`, `ws_certificates`, `ws_rate_limits`) have RLS with owner-only SELECT and explicit deny policies for writes; only `igno-workday` writes them, with the service role, after `auth.getUser()`. `igno-workday` has `verify_jwt = false` because its public routes (`/health`, `GET /certificate`) take no JWT; every POST route checks the JWT itself, requires an allow-listed Origin and is rate-limited in Postgres (`ws_take_rate_limit`, service role only). AI keys and limits are Edge Function secrets: `GEMINI_API_KEY` or `ANTHROPIC_API_KEY`, optional `AI_PROVIDER`, `GEMINI_MODEL`, `AI_DAILY_CAP`, `ALLOWED_ORIGINS`. The older `runs`, `events` and `feedback` tables are not used by this code.
