import { FlatList, Text, View } from 'react-native';

import { Brownies, Button, Muted, Screen } from '@/components/ui';
import {
  useBalances,
  useLedger,
  useMyCouple,
  useMyProfile,
  usePartner,
} from '@/features/profile/api';
import { supabase } from '@/lib/supabase';

export default function ProfileScreen() {
  const profile = useMyProfile();
  const partner = usePartner();
  const couple = useMyCouple();
  const balances = useBalances();
  const ledger = useLedger();

  const balanceOf = (id: string | undefined) =>
    balances.data?.find((b) => b.profile_id === id)?.balance ?? 0;

  return (
    <Screen title="Profile">
      <View className="gap-3 rounded-2xl bg-white p-4 dark:bg-cocoa-800">
        <Text className="text-xl font-semibold text-cocoa-900 dark:text-cocoa-50">
          {profile.data?.display_name}
        </Text>
        <Text className="text-cocoa-600 dark:text-cocoa-200">
          Balance: <Brownies amount={balanceOf(profile.data?.id)} />
        </Text>
        {partner.data ? (
          <Muted>
            {partner.data.display_name} has {balanceOf(partner.data.id)} brownies
          </Muted>
        ) : (
          <Muted>
            Waiting for your partner. Invite code:{' '}
            <Text className="font-bold tracking-widest">{couple.data?.invite_code ?? '…'}</Text>
          </Muted>
        )}
      </View>

      <Text className="mb-2 mt-6 text-lg font-semibold text-cocoa-800 dark:text-cocoa-100">
        Ledger
      </Text>
      <FlatList
        className="flex-1"
        data={ledger.data}
        keyExtractor={(t) => String(t.id)}
        renderItem={({ item }) => (
          <View className="flex-row justify-between py-2">
            <Text className="capitalize text-cocoa-800 dark:text-cocoa-100">
              {item.kind}
              {item.note ? ` · ${item.note}` : ''}
            </Text>
            <Text className={item.amount > 0 ? 'text-emerald-700' : 'text-rose-700'}>
              {item.amount > 0 ? `+${item.amount}` : item.amount}
            </Text>
          </View>
        )}
        ListEmptyComponent={<Muted>No brownies yet.</Muted>}
      />

      <View className="py-4">
        <Button label="Sign out" variant="danger" onPress={() => void supabase.auth.signOut()} />
      </View>
    </Screen>
  );
}
