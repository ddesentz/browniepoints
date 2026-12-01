import { useMutation } from '@tanstack/react-query';

import type { TablesInsert } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

// couple_id / author_id / status are filled in by column defaults + RLS, never by the client.
export type NewAchievement = Pick<
  TablesInsert<'achievements'>,
  'title' | 'note' | 'category' | 'proposed_points' | 'photo_path'
>;

export function useLogAchievement() {
  return useMutation({
    mutationFn: async (input: NewAchievement) => {
      const { data, error } = await supabase.from('achievements').insert(input).select().single();
      if (error) throw error;
      return data;
    },
  });
}
