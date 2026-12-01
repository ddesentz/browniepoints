import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { supabase } from '@/lib/supabase';
import { useUserId } from '@/stores/session';

export function useMyProfile() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.profile(userId ?? 'anon'),
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId!)
        .single();
      if (error) throw error;
      return data;
    },
  });
}

export function usePartner() {
  const userId = useUserId();
  const coupleId = useMyProfile().data?.couple_id;
  return useQuery({
    queryKey: queryKeys.partner(coupleId ?? 'none'),
    enabled: !!coupleId && !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('couple_id', coupleId!)
        .neq('id', userId!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

/** Balances for both partners, derived server-side from the ledger (`public.balances` view). */
export function useBalances() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.balances,
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from('balances').select('*');
      if (error) throw error;
      return data;
    },
  });
}

export function useLedger() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.ledger(userId ?? 'anon'),
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('point_transactions')
        .select('*')
        .eq('profile_id', userId!)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
  });
}

export function usePairing() {
  const queryClient = useQueryClient();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: ['profile'] });

  const create = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('create_couple');
      if (error) throw error;
      return data;
    },
    onSuccess,
  });
  const join = useMutation({
    mutationFn: async (inviteCode: string) => {
      const { data, error } = await supabase.rpc('join_couple', { p_invite_code: inviteCode });
      if (error) throw error;
      return data;
    },
    onSuccess,
  });
  return { create, join };
}

export function useMyCouple() {
  const coupleId = useMyProfile().data?.couple_id;
  return useQuery({
    queryKey: queryKeys.couple(coupleId ?? 'none'),
    enabled: !!coupleId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('couples')
        .select('*')
        .eq('id', coupleId!)
        .single();
      if (error) throw error;
      return data;
    },
  });
}
