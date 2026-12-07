# figma-make-app

React + Vite + Tailwind CSS project running inside Figma Make.

## Development Server

A Vite development server is **already running** on `$PORT` (default 8443). You don't need to start it manually.

- Preview URL: The user can access the running app through the preview panel
- Hot reload: Changes to source files are reflected immediately

## Project Structure

This is the canonical project structure. Start with task-relevant files below. Only follow imports or inspect other files when required, when a documented path is missing, or when the repository contradicts this guide.

- `src/main.tsx` - React entrypoint; renders the IGNO intro page by default, or the design system guidebook when the URL has `?guide`. Each view is lazy-loaded so only its own global CSS enters the document.
- `src/site/Site.tsx` - Intro page: mounts the original static markup (`src/site/intro.html`, styles `src/site/intro.css`, behaviour `src/site/intro.js`) plus the guidebook overlay
- `src/site/IntroGlass.tsx` - Liquid Glass on the intro: portals the theme switch into the `[data-glass="theme"]` slot of `intro.html`, puts glass on the card-sized `.glass` elements and the hero's floating notes, then calls `initIntro()` (so ids the script binds already exist). `src/site/kit.css` gives the intro Tailwind's utilities for the kit only; `src/site/dark.css` is the intro's dark mode, imported last
- `src/site/scene/heroScene.ts` - Three.js frosted glass light orb with the portal ring (reacts to the pointer, no cast shadows) for the intro hero, the guidebook cover and the workstation's track picker (lazy-loaded, desktop/tablet). `src/site/glass.css` is the intro's glass and light layer, imported last in `Site.tsx`
- `src/workstation/glass.css` - Workstation glass and light layer (loaded after `workstation.css` in `entry.tsx`); `src/workstation/dark.css` is its dark mode, loaded last. Card sections (`ws-card`, `ws-track`) carry `data-glass-host` with `<CardGlass />` as their first child
- `src/components/liquid-glass/` - Liquid Glass UI kit (bilalgursen/liquid-glass, MIT), copied verbatim: WebGL2 glass buttons, tabs, cards, button groups, slide-to-confirm and the `controls/` Switch, Checkbox and RangeSlider. Never edit these files; wrap them. `src/components/GlassSurface.tsx` is the wrapper every view uses for cards: `CardGlass` (inside a `data-glass-host`), `GlassSkin` (portals into static markup), `GlassPanel`, `isGlassCard`. Depends on `@ui-sdk/core` and `@ui-sdk/react` (exact versions)
- `src/theme.ts` - The one light/dark theme for every view: `data-theme` and `color-scheme` on `<html>`, stored in localStorage `igno-theme` (follows the system until the user picks), synced across the intro and its iframes by the `storage` event. `index.html` applies it before first paint. `src/components/ThemeToggle.tsx` is the switch every view shows (intro top bar, guidebook nav, workstation header)
- `src/lightField.ts` - Pointer light for the guidebook and the workstation (live mode follows React views): `[data-lit]` highlight, `[data-tilt]` 3D tilt, `[data-spot]` spotlight (the intro runs the same logic in `intro.js`)
- `src/site/GuidebookOverlay.tsx` - Full-screen layer that opens the guidebook in an iframe (`?guide`) whenever the URL hash is `#design-system`; overlay styles live in `src/site/site.css`
- `src/guidebook.tsx` - Guidebook entry; loads `src/App.tsx` and `src/index.css`
- `src/App.tsx` - Design system guidebook component
- `src/index.css` - Guidebook CSS and Tailwind CSS v4 import (guidebook view only); `src/guidebook-dark.css` is its dark mode. `src/guide/GlassShowcase.tsx` holds the guidebook's Liquid Glass demos (3.5 Dark mode, 6.5 glass cards); `src/guide/GuideGlass.tsx` puts glass on the book's card-sized `.glass` elements
- `src/workstation/services/auth.ts` - Account sign-up/login on Supabase Auth (REST, publishable key only); session in localStorage or sessionStorage. `useAccount.ts` is the React hook. UI: an account card above the onboarding pass opens `components/AccountDialog.tsx` (forms in `AccountForms.tsx`) and `components/AccountSheets.tsx` (logout, new password)
- `src/workstation/data/legal.ts` - Sign-up agreements (terms, privacy consent, age, security notice, marketing). Bump `AGREEMENT_VERSION` when the text changes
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

## Theme and Liquid Glass

- Dark mode flips the palette tokens rather than adding new colours: `--ivory` becomes the dark paper (#121110) and `--charcoal` the light ink (#f1ece3), neutrals and glass tokens follow, and functional colours switch to their light versions on dark. Each view's `dark.css` holds the values; scope a rule with `[data-theme='dark']`, or use Tailwind's `dark:` variant (it follows `data-theme`, like the kit).
- Brand specimens (colour swatches, logo stages) and dark islands (dark chapters, the intro's dark sections) re-scope the light values so they keep their real colours.
- Liquid Glass goes on cards only, never on buttons, tabs or links. Glass buttons melt into nearby glass (the kit's cohesion), so a button that scrolls past a fixed one grows a droplet tail. Card glass (`swell={false}`) never melts. Use `GlassSurface.tsx`, not the kit directly.
- Each glass blits its own picture of the page every frame it draws, so keep it to card-sized elements: wide panels, tables and spec lists keep the CSS `.glass` frost (`isGlassCard`). Avoid `live` unless something animates behind the card. A window that opens over the page must lock and unlock `document.body.style.overflow` (all of them do): `GlassSurface` watches that, plus hash changes, resizes and tab visibility, and has every glass retake its picture of the page, or a closed modal stays painted in the cards.
- An explicit `tintColor` overrides the kit's dark-mode tint, so `CardGlass` picks the tint from `useTheme()`. The kit makes a glass host's background, border and box-shadow transparent once it is ready: show selected or hover states with `outline`.
- The intro's CSS is unlayered and wins over Tailwind's layered utilities: keep resets inside `@layer base`.

## Supabase security rules

Follow these for every Supabase change (tables, Edge Functions, auth):

1. Every new table gets RLS enabled in the same migration, with `auth.uid()`-based policies for SELECT, INSERT, UPDATE and DELETE written alongside it.
2. Never use the `service_role` key in client code or in any public environment variable (`VITE_*`, the Pages workflow). The browser only ever gets the publishable key.
3. In servers and Edge Functions, never trust a `user_id` sent by the client. Verify the session with `supabase.auth.getUser()` (the caller's JWT) and use the id it returns.
4. Sensitive columns such as `role`, `is_admin`, points or payment status must not be writable by the client: leave them out of UPDATE/INSERT policies (or guard them with a trigger/column privileges) and change them only from trusted server code. Do not store such values in `user_metadata`, which users can edit themselves.
5. Never commit or expose API keys or secrets (Gemini, Anthropic, Supabase secret/service keys, tokens). They live only in Supabase Edge Function secrets or a local `.env` (git-ignored). `VITE_*` variables end up in the public bundle, so only the publishable key and public URLs may use that prefix. The repository is public: a leaked key must be revoked and rotated, not just deleted from the code.

Current state: there are no tables yet. `igno-ai` (`verify_jwt = false`) takes no user id and serves guests too; if it ever acts per user, add rule 3 first.
