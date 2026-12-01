export const queryKeys = {
  profile: (userId: string) => ['profile', userId] as const,
  couple: (coupleId: string) => ['couple', coupleId] as const,
  partner: (coupleId: string) => ['partner', coupleId] as const,
  feed: (userId: string) => ['feed', userId] as const,
  balances: ['balances'] as const,
  ledger: (userId: string) => ['ledger', userId] as const,
  rewards: (coupleId: string) => ['rewards', coupleId] as const,
  redemptions: (coupleId: string) => ['redemptions', coupleId] as const,
};
