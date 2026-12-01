// Convenience aliases over the generated types. Never hand-write DB shapes: regenerate
// database.types.ts with `pnpm db:types` after changing a migration.
import type { Enums, Tables } from './database.types';

export type Profile = Tables<'profiles'>;
export type Achievement = Tables<'achievements'>;
export type Reward = Tables<'rewards'>;
export type Redemption = Tables<'redemptions'>;
export type PointTransaction = Tables<'point_transactions'>;
export type Balance = Tables<'balances'>;

export type AchievementCategory = Enums<'achievement_category'>;
export type AchievementStatus = Enums<'achievement_status'>;
