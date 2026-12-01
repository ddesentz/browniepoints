import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { TablesInsert } from '@/lib/database.types';
import { queryKeys } from '@/lib/queryKeys';
import { supabase } from '@/lib/supabase';
import { useMyProfile } from '@/features/profile/api';

export function useRewards() {
  const coupleId = useMyProfile().data?.couple_id;
  return useQuery({
    queryKey: queryKeys.rewards(coupleId ?? 'none'),
    enabled: !!coupleId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('rewards')
        .select('*')
        .eq('is_active', true)
        .order('cost');
      if (error) throw error;
      return data;
    },
  });
}

export function useRedemptions() {
  const coupleId = useMyProfile().data?.couple_id;
  return useQuery({
    queryKey: queryKeys.redemptions(coupleId ?? 'none'),
    enabled: !!coupleId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('redemptions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
  });
}

export function useRedeemReward() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (rewardId: string) => {
      const { data, error } = await supabase.rpc('redeem_reward', { p_reward_id: rewardId });
      if (error) throw error;
      return data;
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.balances });
      void queryClient.invalidateQueries({ queryKey: ['redemptions'] });
    },
  });
}

export type NewReward = Pick<TablesInsert<'rewards'>, 'title' | 'description' | 'emoji' | 'cost'>;

export function useAddReward() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: NewReward) => {
      const { data, error } = await supabase.from('rewards').insert(input).select().single();
      if (error) throw error;
      return data;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['rewards'] }),
  });
}
