import type { ReactNode } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';

import { Brownies, Button, Muted, Screen } from '@/components/ui';
import { useRedeemReward, useRewards } from '@/features/bakery/api';
import { useBalances } from '@/features/profile/api';
import { friendlyError } from '@/lib/errors';
import type { Reward } from '@/lib/types';
import { useUserId } from '@/stores/session';

// The Bakery: your partner's catalog (spend your brownies) and your own (what you offer).
// Placeholder: adding/editing your own rewards and fulfilling orders are still TODO.
export default function BakeryScreen() {
  const userId = useUserId();
  const rewards = useRewards();
  const balances = useBalances();
  const myBalance = balances.data?.find((b) => b.profile_id === userId)?.balance ?? 0;

  const partnerRewards = rewards.data?.filter((r) => r.owner_id !== userId) ?? [];
  const myRewards = rewards.data?.filter((r) => r.owner_id === userId) ?? [];

  return (
    <Screen title="The Bakery">
      <ScrollView contentContainerClassName="gap-3 pb-8">
        <Text className="text-cocoa-600 dark:text-cocoa-200">
          You have <Brownies amount={myBalance} /> to spend.
        </Text>

        <Section title="Your partner's Bakery">
          {partnerRewards.length === 0 ? <Muted>No treats listed yet.</Muted> : null}
          {partnerRewards.map((reward) => (
            <RewardRow key={reward.id} reward={reward} canRedeem={myBalance >= reward.cost} />
          ))}
        </Section>

        <Section title="Your Bakery">
          {myRewards.length === 0 ? <Muted>Add treats your partner can buy.</Muted> : null}
          {myRewards.map((reward) => (
            <RewardRow key={reward.id} reward={reward} />
          ))}
        </Section>
      </ScrollView>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="mt-2 gap-2">
      <Text className="text-lg font-semibold text-cocoa-800 dark:text-cocoa-100">{title}</Text>
      {children}
    </View>
  );
}

function RewardRow({ reward, canRedeem }: { reward: Reward; canRedeem?: boolean }) {
  const redeem = useRedeemReward();
  const isPartners = canRedeem !== undefined;

  return (
    <View className="flex-row items-center gap-3 rounded-2xl bg-white p-4 dark:bg-cocoa-800">
      <Text className="text-3xl">{reward.emoji ?? '🍰'}</Text>
      <View className="flex-1">
        <Text className="font-semibold text-cocoa-900 dark:text-cocoa-50">{reward.title}</Text>
        <Brownies amount={reward.cost} />
      </View>
      {isPartners ? (
        <Button
          label="Redeem"
          disabled={!canRedeem}
          loading={redeem.isPending}
          onPress={() =>
            redeem.mutate(reward.id, {
              onSuccess: () => Alert.alert('Order placed!', `${reward.title} is on its way.`),
              onError: (error) => Alert.alert('Could not redeem', friendlyError(error)),
            })
          }
        />
      ) : null}
    </View>
  );
}
