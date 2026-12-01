import { Alert, FlatList, RefreshControl, Text, View } from 'react-native';

import { Brownies, Button, Centered, Muted, Screen } from '@/components/ui';
import { friendlyError } from '@/lib/errors';
import { useMyProfile } from '@/features/profile/api';
import { useUserId } from '@/stores/session';

import { type FeedItem, usePartnerFeed, useReviewAchievement } from './api';
import { useFeedRealtime } from './useFeedRealtime';

export function FeedScreen() {
  const userId = useUserId();
  const profile = useMyProfile();
  const feed = usePartnerFeed();
  useFeedRealtime(profile.data?.couple_id, userId);

  return (
    <Screen title="Feed">
      {feed.isPending ? (
        <Centered>
          <Muted>Loading…</Muted>
        </Centered>
      ) : feed.isError ? (
        <Centered>
          <Text className="text-rose-700">{friendlyError(feed.error)}</Text>
        </Centered>
      ) : (
        <FlatList
          data={feed.data}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <AchievementCard item={item} />}
          ItemSeparatorComponent={Separator}
          refreshControl={
            <RefreshControl refreshing={feed.isRefetching} onRefresh={() => void feed.refetch()} />
          }
          ListEmptyComponent={
            <Centered>
              <Muted>Nothing from your partner yet.</Muted>
            </Centered>
          }
        />
      )}
    </Screen>
  );
}

function Separator() {
  return <View className="h-3" />;
}

function AchievementCard({ item }: { item: FeedItem }) {
  const review = useReviewAchievement();
  const decide = (decision: 'approve' | 'reject') =>
    review.mutate(
      { id: item.id, decision },
      { onError: (error) => Alert.alert('Could not save review', friendlyError(error)) },
    );

  return (
    <View testID={`achievement-${item.id}`} className="rounded-2xl bg-white p-4 dark:bg-cocoa-800">
      <View className="flex-row items-start justify-between">
        <View className="flex-1 pr-3">
          <Text className="text-lg font-semibold text-cocoa-900 dark:text-cocoa-50">
            {item.title}
          </Text>
          <Muted>
            {item.author?.display_name ?? 'Partner'} · {item.category}
          </Muted>
        </View>
        <Brownies amount={item.proposed_points} />
      </View>
      {item.note ? (
        <Text className="mt-2 text-cocoa-800 dark:text-cocoa-100">{item.note}</Text>
      ) : null}

      {item.status === 'pending' ? (
        <View className="mt-3 flex-row gap-3">
          <View className="flex-1">
            <Button label="Approve" onPress={() => decide('approve')} disabled={review.isPending} />
          </View>
          <View className="flex-1">
            <Button
              label="Reject"
              variant="secondary"
              onPress={() => decide('reject')}
              disabled={review.isPending}
            />
          </View>
        </View>
      ) : (
        <Text className="mt-3 text-sm font-medium uppercase text-cocoa-400">{item.status}</Text>
      )}
    </View>
  );
}
