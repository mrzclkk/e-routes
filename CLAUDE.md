# CLAUDE.md

## Project

E-ROUTE — a React Native + TypeScript mobile app for EV route planning and
charging station discovery in Turkey. Users get a route, see the charging
stations along it (location, availability, price, power), and can filter
and sort them. Notifications and the route-aware chatbot are paid features.

## Code Style

- TypeScript strict mode. No `any` without a comment explaining why.
- Functional components and hooks only — no class components.
- One component per file. Colocate `StyleSheet.create` styles in the same
  file unless the style is shared across screens.
- Naming: PascalCase for components, camelCase for functions/variables,
  SCREAMING_SNAKE_CASE for constants.
- Prefer composition over inheritance; keep components small and focused.

## Architecture

- Repo layout: `mobile/` (React Native app), `backend/` (API layer),
  `shared/` (TypeScript types/interfaces shared between mobile and backend).
- Charging station data comes exclusively from third-party APIs / OCPI
  integrations (e.g. Trugo, Eşarj, ZES, Sharz, or an aggregator). Never
  build or persist a self-maintained "master" station database — cache and
  normalize third-party responses instead.
- All third-party charging network responses must be normalized to a single
  internal `Station` type before reaching the mobile client. Normalization
  logic lives in `backend/`, never in the client.
- Free vs. Premium feature gating (station notifications, chatbot) is
  enforced server-side. Client-side checks are UX only, never the source of
  truth.
- Any decision not covered here (backend framework, map/routing engine,
  push notification provider, payment/subscription provider, chatbot
  architecture) must be proposed with a reason, not chosen silently — see
  `kararlar.md` for the open items and record the outcome there once
  decided.

## Forbidden

- Do not add a new dependency without stating the reason in the commit
  message.
- Do not hardcode API keys, tokens, or charging-network credentials — use
  environment variables and add them to `.env.example`, never `.env`.
- Do not implement or wire up payment/subscription logic without explicit
  approval — flag it and stop instead of proceeding.
- Do not touch files outside the scope stated in the current task prompt.
- Do not start implementation before the architecture plan for that phase
  has been explicitly approved.

## Git Workflow

- **All commits and pushes are made under the user's own name and git
  identity.** Never attribute a commit to an AI/agent, and never add an AI
  co-authorship trailer (e.g. no `Co-Authored-By` line for the agent).
- Before committing, confirm the local `git config user.name` /
  `user.email` match the project owner's identity. If they don't, stop and
  ask instead of committing under the wrong identity.
- Never push without being explicitly asked to.
- Write commit messages in imperative mood, describing the "why" over the
  "what".

## Commands

- Install: `npm install` (repo root, sets up all workspaces)
- Lint: `npm run lint` (all packages) · single package:
  `npm run lint --workspace backend`
- Typecheck: `npm run typecheck` (all packages)
- Test: `npm run test` (all packages) · single package:
  `npm run test --workspace mobile`
- Run the app (iOS): `npm run start --workspace mobile -- --ios`
  (the local Supabase server must also be up: `cd backend && supabase start`)
- Run backend Edge Functions locally: `cd backend && supabase functions serve`
  (requires Docker and the Supabase CLI, neither installed in this
  environment as of Faz 2 — see docs/superpowers/plans/2026-09-03-faz-2-iskele-ve-sozlesme.md
  Task 5 for the deferred manual verification steps)
