Objective: add login + signup to Arca web (apps/web), porting Sego's Auth.js Credentials setup.
Branch: feat/auth-login-signup (worktree ../arca-auth, from origin/main). Delivery: ask-on-risk. Test runner: `node --test` (Node 26 native TS) for pure rules; manual run against local Postgres (docker) for flows.

## Specs

- S1. "necesito el plan para completar el login y signup usa el estilo de sego para esto" — "es para completar arca y como ya tenemos ese codigo usarlo para que sea mas facil implementarlo". Reuse Sego's `sego_frontend` Auth.js (Credentials, JWT session 4h, `proxy.ts`, `next-auth.d.ts`) instead of writing auth from scratch.
- S2. Signup role decision: "A)" = a new account is **pending**; the fiscalizador (Admin) assigns its role from `/fiscalizador/actores`.
- S3. Users live in Postgres (`users` table in `db/schema.sql`), passwords hashed with bcrypt. Login validated in `authorize()` against the DB (no Sego backend).
- S4. Role-scoped access: Admin → `/fiscalizador/**`; Authority+slug → `/financiador/<slug>`; Institution+slug → `/ejecutor/<slug>`; Supplier → `/proveedor`. Public pages stay open: `/`, `/demo`, `/panel`, `/explorar/**`, `/verificar`, `/reportes`, `/vision`.
- S5. Server actions that sign with a role's key check the session role (otherwise route protection is cosmetic). `verifyDocument` and `/demo` `attemptPayment` stay public.
- S6. Pending/rejected accounts cannot sign in (message says the account awaits approval).
- Assumption: auth fails closed when `DATABASE_URL` or `AUTH_SECRET` is missing (role pages redirect to /login, login shows a config error).
- Assumption: a seed script creates one active account per demo role (password from env) so the demo stays usable.

## Tasks

| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T1 | S3, S6 | inline | done | 9fafdd3 |
| T2 | S1, S3, S6 | inline | done | 9fafdd3 |
| T3 | S1, S2 | inline | done | bd4e6d8 |
| T4 | S4, S5 | inline | done | bd4e6d8 |
| T5 | S2 | inline | done | bd4e6d8 |

- T1: `users` table + `lib/auth-rules.ts` (pure: password policy, access rules) with node tests + `lib/users.ts` (DB) + seed script.
- T2: Auth.js config (`src/auth.ts`), route handler, `next-auth.d.ts`, deps (next-auth beta, bcryptjs, zod).
- T3: `/login` and `/signup` pages + server actions, Arca styling.
- T4: `proxy.ts` + action guards + session menu in AppShell.
- T5: pending users list with approve (role+slug) / reject in `/fiscalizador/actores`.

Route evidence: all inline; units share auth.ts/users.ts, so no independent parallel units (Writer trigger not met).
Risk: item 2 (auth, credentials, guards) → independent verifier at feature end.

## Log

- L1 (2026-12-07): "necesito el plan para completar el login y signup usa el estilo de sego para esto"
- L2 (2026-12-07): "es para completar arca y como ya tenemos ese codigo usarlo para que sea mas facil implementarlo"
- L3 (2026-12-07): "excelente dale con eso /goal, A)"
- L4: Sego has no public signup (syncup calls nonexistent `POST /auth/register`; backend register routes need UserManage). Port only sego_frontend Auth.js; signup is new in Arca.
- L5: Verified on local build + Postgres: proxy redirects, role isolation, 15 server-action checks (guards, pending login, signup, grant/reject, open redirect), public pages 200, 11 unit tests green. Fixed prerender error with connection() before auth(). Independent verifier stopped (usage limit) — pending.
