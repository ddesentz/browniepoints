# Brownie Points

A personal iPhone app (Android-compatible) for a couple. Each partner logs daily relationship
achievements; the **other** partner approves them, which awards points ("brownies"). Brownies are
spent on prizes in the partner's reward catalog ("the Bakery"). Distribution: TestFlight internal
testing. May be open-sourced later, so keep secrets out of the repo and keep it license-clean.

## Layout

```
apps/mobile/          Expo app (Expo Router, routes in src/app/)
  src/app/            screens: sign-in, pair, (tabs)/{index=feed, log, bakery, profile}
  src/features/       per-feature hooks/components (feed, profile, bakery, achievements, auth, notifications)
  src/lib/            supabase client, env, generated database.types.ts, query keys, errors
  src/stores/         Zustand stores (auth session)
  AGENTS.md           Expo's agent notes (read it: Expo APIs change every SDK)
supabase/
  config.jsonc        local stack config (ports 553xx, not the 543xx defaults)
  migrations/         schema, RLS, functions, realtime/storage, push trigger + pg_cron
  seed.sql            demo couple (Alex & Bailey)
  tests/database/     pgTAP tests (RLS + ledger rules)
  functions/notify-partner/  Edge Function: Expo push to the partner
```

## Decisions (already made; don't relitigate without asking)

- **Stack:** Expo SDK 58 + React Native 0.88 + TypeScript (strict, `noUncheckedIndexedAccess`),
  Expo Router, NativeWind v4 (Tailwind v3), TanStack Query (server state), Zustand (client state).
- **Backend:** Supabase via the CLI (Postgres, Auth, Realtime, Storage, Edge Functions). The CLI is a
  pinned devDependency; run it as `pnpm exec supabase …`.
- **DB types are generated, never hand-written.** After changing a migration: `pnpm db:reset && pnpm db:types`.
  Use the aliases in `src/lib/types.ts` (`Tables<'…'>`).
- **Auth:** Sign in with Apple (`expo-apple-authentication`) -> `supabase.auth.signInWithIdToken`.
  Local dev also has email/password seed users, shown only under `__DEV__`.
- **Data model rules:**
  - RLS on every table, scoped to the caller's couple via `private.current_couple_id()`.
  - Only the partner can approve/reject an achievement, never the poster (enforced in
    `approve_achievement`/`reject_achievement` and a CHECK constraint).
  - `point_transactions` is an **append-only ledger** (earn/spend/bonus/adjustment, signed amount).
    A trigger rejects UPDATE/DELETE/TRUNCATE. Balance = `sum(amount)` via the `balances` view.
    **Never add a mutable balance column.** Corrections are compensating `adjustment` rows.
  - Clients cannot write the ledger, redemptions or review fields directly (column grants + RLS);
    all point movement goes through SECURITY DEFINER functions: `approve_achievement`,
    `reject_achievement`, `redeem_reward` (locks the profile row, checks balance, inserts spend;
    raises `insufficient_brownies`), `fulfill_redemption`, `cancel_redemption` (refund = adjustment),
    plus pairing: `create_couple`, `join_couple(invite_code)`.
  - A reward belongs to the partner who offers it (`owner_id`); the other partner redeems it.
  - DB functions raise short snake_case messages; map them in `src/lib/errors.ts`.
- **Realtime:** `achievements` and `redemptions` are in the `supabase_realtime` publication. The feed
  subscribes with a `couple_id=eq.<id>` filter and invalidates TanStack queries on events.
- **Push:** `expo-notifications` stores the Expo push token on `profiles.push_token`. An AFTER INSERT
  trigger on achievements/redemptions calls the `notify-partner` Edge Function via `pg_net`, using a URL
  and the project secret key stored in **Vault** (`notify_partner_url`, `notify_partner_api_key`).
  Missing secrets = no-op. Locally, `pnpm db:start`/`db:reset` set them via
  `supabase/scripts/set-local-vault-secrets.sh` (reads the key from `supabase status`; never commit
  keys, since GitHub push protection blocks them). Set them by hand on hosted projects.
- **pg_cron:** `daily-streaks` job calls `private.run_daily_streaks()` (placeholder, no-op).
- **EAS:** `eas.json` profiles development / development-simulator / preview / production.
  Production builds go to TestFlight via `eas submit`. EAS Update channels match profile names;
  `runtimeVersion` policy is `appVersion`.
- **Tooling:** pnpm workspace (hoisted `node_modules`, required for Expo autolinking), oxlint +
  ESLint (`eslint-config-expo`, ESLint 9: eslint-plugin-react doesn't support 10 yet), Prettier,
  jest-expo + React Native Testing Library v14 (`render`/`fireEvent`/`act` are **async**, so await them).
- **Registries:** public only. `.npmrc` pins `registry.npmjs.org` (root and `apps/mobile`). pnpm's
  `minimumReleaseAge` supply-chain policy is on; don't add `minimumReleaseAgeExclude` entries.
  Pick a slightly older version instead. Install Expo packages with `pnpm expo install <pkg>`
  (from `apps/mobile`) so versions match the SDK.

## Commands (run from the repo root unless noted)

```bash
pnpm install              # install everything
pnpm db:start             # supabase start (Docker); applies migrations + seed
pnpm db:reset             # re-apply migrations + seed (+ local Vault secrets)
pnpm db:secrets           # re-wire local push trigger secrets only
pnpm db:test              # pgTAP tests in supabase/tests
pnpm db:types             # regenerate apps/mobile/src/lib/database.types.ts
pnpm db:stop
pnpm dev                  # expo start (apps/mobile)
pnpm typecheck | pnpm lint | pnpm test | pnpm format
pnpm check                # typecheck + lint + format:check + test
```

Local endpoints: API `http://127.0.0.1:55321`, DB `postgresql://postgres:postgres@127.0.0.1:55322/postgres`,
Studio `http://127.0.0.1:55323`, Mailpit `http://127.0.0.1:55324`. Seed logins: `alex@example.com` /
`bailey@example.com`, password `brownies`.

## Conventions

- Before calling an Expo / EAS / RN API, check the versioned docs (see `apps/mobile/AGENTS.md`).
- New tables: enable RLS, revoke defaults, grant only needed columns, add pgTAP coverage.
- Route files in `src/app/` stay thin; put logic in `src/features/<feature>/`.
- Done means `pnpm check` and `pnpm db:test` pass.

## Open TODOs / placeholders

- Achievement photo upload (bucket `achievement-photos/<couple_id>/…` and policies exist; UI does not).
- Bakery: add/edit own rewards UI (`useAddReward` exists), fulfill/cancel orders UI, redemptions Realtime.
- Streak logic in `private.run_daily_streaks()`.
- Push: receipts, invalid-token cleanup.
- Replace placeholder bundle ID `com.browniepoints.app` (app.json + supabase/config.jsonc) and
  `ascAppId` in eas.json; run `eas init` to add the EAS project ID (needed for push tokens + updates).
