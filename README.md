# Brownie Points 🍫

A tiny app for two. Log the nice things you do for each other, your partner approves them, and you
earn **brownies**. Spend brownies on treats your partner lists in their **Bakery**.

- **Mobile:** Expo (SDK 58) · React Native · TypeScript · Expo Router · NativeWind · TanStack Query · Zustand
- **Backend:** Supabase (Postgres + RLS, Auth with Sign in with Apple, Realtime, Storage, Edge Functions, pg_cron)
- **Shipping:** EAS Build → TestFlight (internal testing), EAS Update for OTA updates

## Prerequisites

- Node 22+ (developed on 24) and pnpm 12 (`corepack enable` or a standalone pnpm)
- Docker (for the local Supabase stack)
- For iOS device builds: an Apple Developer account and an Expo account (`npx eas-cli login`)

## Getting started

```bash
pnpm install
pnpm db:start                                  # local Supabase on ports 553xx + demo seed
cp apps/mobile/.env.example apps/mobile/.env.local
pnpm dev                                       # Metro / expo start
```

The app uses native modules (Apple auth, notifications), so run it in a **development build**
(`npx eas-cli build --profile development` or `development-simulator`) rather than Expo Go. On a
physical device, set `EXPO_PUBLIC_SUPABASE_URL` to your computer's LAN IP.

In development builds the sign-in screen offers **Continue as Alex / Bailey**, the seeded demo couple.

## How it works

| Concept      | Where                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Couples      | `couples` + `profiles.couple_id`; pair with `create_couple()` / `join_couple(code)`                                    |
| Achievements | `achievements` (pending → approved/rejected). Only the partner can review                                              |
| Brownies     | `point_transactions`: append-only ledger; balance is the `balances` view (sum of the ledger)                           |
| The Bakery   | `rewards` (owned by the partner offering them) and `redemptions`; `redeem_reward()` checks funds and spends atomically |
| Live updates | Realtime on `achievements` and `redemptions`                                                                           |
| Push         | DB trigger → `notify-partner` Edge Function → Expo Push API                                                            |

See [`CLAUDE.md`](CLAUDE.md) for the full set of design decisions and conventions.

## Scripts

| Command         | What it does                                      |
| --------------- | ------------------------------------------------- |
| `pnpm dev`      | Start Metro for the mobile app                    |
| `pnpm check`    | Typecheck, lint (oxlint + ESLint), Prettier, Jest |
| `pnpm db:start` | Start local Supabase (applies migrations + seed)  |
| `pnpm db:reset` | Rebuild the local DB from migrations + seed       |
| `pnpm db:test`  | Run pgTAP database tests                          |
| `pnpm db:types` | Regenerate TypeScript types from the local schema |

## Releasing (TestFlight)

1. `cd apps/mobile && npx eas-cli init` (adds the EAS project ID) and `npx eas-cli update:configure`.
2. Set the real bundle identifier in `app.json` and `supabase/config.jsonc` (Apple provider client ID),
   and `ascAppId` in `eas.json`.
3. Link a hosted Supabase project, push migrations (`pnpm exec supabase db push`), enable the Apple
   provider, deploy the function (`pnpm exec supabase functions deploy notify-partner`), and create
   the Vault secrets `notify_partner_url` and `notify_partner_api_key`.
4. `npx eas-cli build --profile production --platform ios --auto-submit`.

## License

Not yet licensed. All rights reserved until a license is added.
