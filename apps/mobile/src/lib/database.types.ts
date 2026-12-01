export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      achievements: {
        Row: {
          author_id: string;
          category: Database['public']['Enums']['achievement_category'];
          couple_id: string;
          created_at: string;
          id: string;
          note: string | null;
          photo_path: string | null;
          proposed_points: number;
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: Database['public']['Enums']['achievement_status'];
          title: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string;
          category?: Database['public']['Enums']['achievement_category'];
          couple_id?: string;
          created_at?: string;
          id?: string;
          note?: string | null;
          photo_path?: string | null;
          proposed_points: number;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database['public']['Enums']['achievement_status'];
          title: string;
        };
        Update: {
          author_id?: string;
          category?: Database['public']['Enums']['achievement_category'];
          couple_id?: string;
          created_at?: string;
          id?: string;
          note?: string | null;
          photo_path?: string | null;
          proposed_points?: number;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database['public']['Enums']['achievement_status'];
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'achievements_author_id_fkey';
            columns: ['author_id'];
            isOneToOne: false;
            referencedRelation: 'balances';
            referencedColumns: ['profile_id'];
          },
          {
            foreignKeyName: 'achievements_author_id_fkey';
            columns: ['author_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'achievements_couple_id_fkey';
            columns: ['couple_id'];
            isOneToOne: false;
            referencedRelation: 'couples';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'achievements_reviewed_by_fkey';
            columns: ['reviewed_by'];
            isOneToOne: false;
            referencedRelation: 'balances';
            referencedColumns: ['profile_id'];
          },
          {
            foreignKeyName: 'achievements_reviewed_by_fkey';
            columns: ['reviewed_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      couples: {
        Row: {
          created_at: string;
          created_by: string;
          id: string;
          invite_code: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by: string;
          id?: string;
          invite_code: string;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          id?: string;
          invite_code?: string;
        };
        Relationships: [];
      };
      point_transactions: {
        Row: {
          achievement_id: string | null;
          amount: number;
          couple_id: string;
          created_at: string;
          created_by: string | null;
          id: number;
          kind: Database['public']['Enums']['transaction_kind'];
          note: string | null;
          profile_id: string;
          redemption_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          achievement_id?: string | null;
          amount: number;
          couple_id: string;
          created_at?: string;
          created_by?: string | null;
          id?: never;
          kind: Database['public']['Enums']['transaction_kind'];
          note?: string | null;
          profile_id: string;
          redemption_id?: string | null;
        };
        Update: {
          achievement_id?: string | null;
          amount?: number;
          couple_id?: string;
          created_at?: string;
          created_by?: string | null;
          id?: never;
          kind?: Database['public']['Enums']['transaction_kind'];
          note?: string | null;
          profile_id?: string;
          redemption_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'point_transactions_achievement_id_fkey';
            columns: ['achievement_id'];
            isOneToOne: false;
            referencedRelation: 'achievements';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'point_transactions_couple_id_fkey';
            columns: ['couple_id'];
            isOneToOne: false;
            referencedRelation: 'couples';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'point_transactions_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'balances';
            referencedColumns: ['profile_id'];
          },
          {
            foreignKeyName: 'point_transactions_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'point_transactions_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: false;
            referencedRelation: 'balances';
            referencedColumns: ['profile_id'];
          },
          {
            foreignKeyName: 'point_transactions_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'point_transactions_redemption_id_fkey';
            columns: ['redemption_id'];
            isOneToOne: false;
            referencedRelation: 'redemptions';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          couple_id: string | null;
          created_at: string;
          display_name: string;
          id: string;
          push_token: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          couple_id?: string | null;
          created_at?: string;
          display_name: string;
          id: string;
          push_token?: string | null;
          updated_at?: string;
        };
        Update: {
          couple_id?: string | null;
          created_at?: string;
          display_name?: string;
          id?: string;
          push_token?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'profiles_couple_id_fkey';
            columns: ['couple_id'];
            isOneToOne: false;
            referencedRelation: 'couples';
            referencedColumns: ['id'];
          },
        ];
      };
      redemptions: {
        Row: {
          cost: number;
          couple_id: string;
          created_at: string;
          fulfiller_id: string;
          id: string;
          requester_id: string;
          resolved_at: string | null;
          resolved_by: string | null;
          reward_id: string | null;
          reward_title: string;
          status: Database['public']['Enums']['redemption_status'];
        };
        ComputedFields: never;
        Insert: {
          cost: number;
          couple_id: string;
          created_at?: string;
          fulfiller_id: string;
          id?: string;
          requester_id: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          reward_id?: string | null;
          reward_title: string;
          status?: Database['public']['Enums']['redemption_status'];
        };
        Update: {
          cost?: number;
          couple_id?: string;
          created_at?: string;
          fulfiller_id?: string;
          id?: string;
          requester_id?: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          reward_id?: string | null;
          reward_title?: string;
          status?: Database['public']['Enums']['redemption_status'];
        };
        Relationships: [
          {
            foreignKeyName: 'redemptions_couple_id_fkey';
            columns: ['couple_id'];
            isOneToOne: false;
            referencedRelation: 'couples';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'redemptions_fulfiller_id_fkey';
            columns: ['fulfiller_id'];
            isOneToOne: false;
            referencedRelation: 'balances';
            referencedColumns: ['profile_id'];
          },
          {
            foreignKeyName: 'redemptions_fulfiller_id_fkey';
            columns: ['fulfiller_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'redemptions_requester_id_fkey';
            columns: ['requester_id'];
            isOneToOne: false;
            referencedRelation: 'balances';
            referencedColumns: ['profile_id'];
          },
          {
            foreignKeyName: 'redemptions_requester_id_fkey';
            columns: ['requester_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'redemptions_resolved_by_fkey';
            columns: ['resolved_by'];
            isOneToOne: false;
            referencedRelation: 'balances';
            referencedColumns: ['profile_id'];
          },
          {
            foreignKeyName: 'redemptions_resolved_by_fkey';
            columns: ['resolved_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'redemptions_reward_id_fkey';
            columns: ['reward_id'];
            isOneToOne: false;
            referencedRelation: 'rewards';
            referencedColumns: ['id'];
          },
        ];
      };
      rewards: {
        Row: {
          cost: number;
          couple_id: string;
          created_at: string;
          description: string | null;
          emoji: string | null;
          id: string;
          is_active: boolean;
          owner_id: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          cost: number;
          couple_id?: string;
          created_at?: string;
          description?: string | null;
          emoji?: string | null;
          id?: string;
          is_active?: boolean;
          owner_id?: string;
          title: string;
        };
        Update: {
          cost?: number;
          couple_id?: string;
          created_at?: string;
          description?: string | null;
          emoji?: string | null;
          id?: string;
          is_active?: boolean;
          owner_id?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'rewards_couple_id_fkey';
            columns: ['couple_id'];
            isOneToOne: false;
            referencedRelation: 'couples';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'rewards_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'balances';
            referencedColumns: ['profile_id'];
          },
          {
            foreignKeyName: 'rewards_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      balances: {
        Row: {
          balance: number | null;
          couple_id: string | null;
          lifetime_earned: number | null;
          profile_id: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: 'profiles_couple_id_fkey';
            columns: ['couple_id'];
            isOneToOne: false;
            referencedRelation: 'couples';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Functions: {
      approve_achievement: {
        Args: { p_achievement_id: string };
        Returns: {
          author_id: string;
          category: Database['public']['Enums']['achievement_category'];
          couple_id: string;
          created_at: string;
          id: string;
          note: string | null;
          photo_path: string | null;
          proposed_points: number;
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: Database['public']['Enums']['achievement_status'];
          title: string;
        };
        SetofOptions: {
          from: '*';
          to: 'achievements';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      cancel_redemption: {
        Args: { p_redemption_id: string };
        Returns: {
          cost: number;
          couple_id: string;
          created_at: string;
          fulfiller_id: string;
          id: string;
          requester_id: string;
          resolved_at: string | null;
          resolved_by: string | null;
          reward_id: string | null;
          reward_title: string;
          status: Database['public']['Enums']['redemption_status'];
        };
        SetofOptions: {
          from: '*';
          to: 'redemptions';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      create_couple: {
        Args: Record<PropertyKey, never>;
        Returns: {
          created_at: string;
          created_by: string;
          id: string;
          invite_code: string;
        };
        SetofOptions: {
          from: '*';
          to: 'couples';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      fulfill_redemption: {
        Args: { p_redemption_id: string };
        Returns: {
          cost: number;
          couple_id: string;
          created_at: string;
          fulfiller_id: string;
          id: string;
          requester_id: string;
          resolved_at: string | null;
          resolved_by: string | null;
          reward_id: string | null;
          reward_title: string;
          status: Database['public']['Enums']['redemption_status'];
        };
        SetofOptions: {
          from: '*';
          to: 'redemptions';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      join_couple: {
        Args: { p_invite_code: string };
        Returns: {
          created_at: string;
          created_by: string;
          id: string;
          invite_code: string;
        };
        SetofOptions: {
          from: '*';
          to: 'couples';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      redeem_reward: {
        Args: { p_reward_id: string };
        Returns: {
          cost: number;
          couple_id: string;
          created_at: string;
          fulfiller_id: string;
          id: string;
          requester_id: string;
          resolved_at: string | null;
          resolved_by: string | null;
          reward_id: string | null;
          reward_title: string;
          status: Database['public']['Enums']['redemption_status'];
        };
        SetofOptions: {
          from: '*';
          to: 'redemptions';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      reject_achievement: {
        Args: { p_achievement_id: string };
        Returns: {
          author_id: string;
          category: Database['public']['Enums']['achievement_category'];
          couple_id: string;
          created_at: string;
          id: string;
          note: string | null;
          photo_path: string | null;
          proposed_points: number;
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: Database['public']['Enums']['achievement_status'];
          title: string;
        };
        SetofOptions: {
          from: '*';
          to: 'achievements';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
    };
    Enums: {
      achievement_category: 'chores' | 'romance' | 'support' | 'adventure' | 'thoughtful' | 'other';
      achievement_status: 'pending' | 'approved' | 'rejected';
      redemption_status: 'requested' | 'fulfilled' | 'cancelled';
      transaction_kind: 'earn' | 'spend' | 'bonus' | 'adjustment';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      achievement_category: ['chores', 'romance', 'support', 'adventure', 'thoughtful', 'other'],
      achievement_status: ['pending', 'approved', 'rejected'],
      redemption_status: ['requested', 'fulfilled', 'cancelled'],
      transaction_kind: ['earn', 'spend', 'bonus', 'adjustment'],
    },
  },
} as const;
