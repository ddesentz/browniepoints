// Database functions raise short machine-readable messages (see supabase/migrations/*_functions.sql).
// Map them to something friendly for the UI.
const MESSAGES: Record<string, string> = {
  insufficient_brownies: "You don't have enough brownies for that yet.",
  cannot_review_own_achievement: 'Your partner has to review your achievements.',
  achievement_already_reviewed: 'That achievement was already reviewed.',
  cannot_redeem_own_reward: "That's in your own Bakery. Your partner redeems it.",
  reward_inactive: 'That reward is no longer available.',
  invalid_invite_code: "That invite code doesn't match any couple.",
  couple_full: 'That couple already has two partners.',
  already_paired: "You're already paired.",
};

export function friendlyError(error: unknown): string {
  const message =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message)
      : String(error);
  return MESSAGES[message] ?? message;
}
