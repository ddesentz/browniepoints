import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { queryKeys } from '@/lib/queryKeys';
import { supabase } from '@/lib/supabase';

/**
 * Subscribes to achievement changes for the couple and refetches the feed and balances.
 * Realtime enforces RLS, so only the couple's rows are delivered; the filter keeps traffic small.
 */
export function useFeedRealtime(coupleId: string | null | undefined, userId: string | null) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!coupleId || !userId) return;

    const channel = supabase
      .channel(`achievements:${coupleId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'achievements', filter: `couple_id=eq.${coupleId}` },
        () => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.feed(userId) });
          void queryClient.invalidateQueries({ queryKey: queryKeys.balances });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [coupleId, userId, queryClient]);
}
