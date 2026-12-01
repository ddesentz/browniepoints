import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { supabase } from '@/lib/supabase';
import type { Achievement } from '@/lib/types';
import { useUserId } from '@/stores/session';

export type FeedItem = Achievement & { author: { display_name: string } | null };

/**
 * The partner's achievements: pending first (enum order is pending < approved < rejected),
 * newest first within each group. RLS already limits rows to the caller's couple.
 */
export async function fetchPartnerFeed(userId: string): Promise<FeedItem[]> {
  const { data, error } = await supabase
    .from('achievements')
    .select('*, author:profiles!achievements_author_id_fkey(display_name)')
    .neq('author_id', userId)
    .order('status', { ascending: true })
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return data;
}

export function usePartnerFeed() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.feed(userId ?? 'anon'),
    enabled: !!userId,
    queryFn: () => fetchPartnerFeed(userId!),
  });
}

type Review = { id: string; decision: 'approve' | 'reject' };

/** Approve/reject via the security-definer RPCs, with an optimistic status flip. */
export function useReviewAchievement() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const key = queryKeys.feed(userId ?? 'anon');

  return useMutation({
    mutationFn: async ({ id, decision }: Review) => {
      const { data, error } =
        decision === 'approve'
          ? await supabase.rpc('approve_achievement', { p_achievement_id: id })
          : await supabase.rpc('reject_achievement', { p_achievement_id: id });
      if (error) throw error;
      return data;
    },
    onMutate: async ({ id, decision }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<FeedItem[]>(key);
      queryClient.setQueryData<FeedItem[]>(key, (items) =>
        items?.map((item) =>
          item.id === id
            ? { ...item, status: decision === 'approve' ? 'approved' : 'rejected' }
            : item,
        ),
      );
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: key });
      void queryClient.invalidateQueries({ queryKey: queryKeys.balances });
    },
  });
}
