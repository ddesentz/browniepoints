import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { Button, Muted, Screen } from '@/components/ui';
import { useLogAchievement } from '@/features/achievements/api';
import { Constants } from '@/lib/database.types';
import { friendlyError } from '@/lib/errors';
import type { AchievementCategory } from '@/lib/types';

const POINT_OPTIONS = [5, 10, 15, 25, 50];

export default function LogAchievementScreen() {
  const log = useLogAchievement();
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [category, setCategory] = useState<AchievementCategory>('other');
  const [points, setPoints] = useState(10);

  const submit = () =>
    log.mutate(
      { title: title.trim(), note: note.trim() || null, category, proposed_points: points },
      {
        onSuccess: () => {
          setTitle('');
          setNote('');
          Alert.alert('Sent for review', 'Your partner will approve it to award the brownies.');
        },
        onError: (error) => Alert.alert('Could not log achievement', friendlyError(error)),
      },
    );

  return (
    <Screen title="Log an achievement">
      <ScrollView contentContainerClassName="gap-4 pb-8" keyboardShouldPersistTaps="handled">
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="What did you do?"
          maxLength={120}
          className="rounded-xl bg-white px-4 py-3 text-lg dark:bg-cocoa-800 dark:text-white"
        />
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Add a note (optional)"
          multiline
          maxLength={1000}
          className="min-h-20 rounded-xl bg-white px-4 py-3 dark:bg-cocoa-800 dark:text-white"
        />

        <Text className="font-semibold text-cocoa-800 dark:text-cocoa-100">Category</Text>
        <Chips
          options={Constants.public.Enums.achievement_category}
          value={category}
          onChange={setCategory}
        />

        <Text className="font-semibold text-cocoa-800 dark:text-cocoa-100">
          Brownies to ask for
        </Text>
        <Chips options={POINT_OPTIONS} value={points} onChange={setPoints} />

        {/* TODO: optional photo via expo-image-picker -> Storage bucket `achievement-photos/<couple_id>/…` */}
        <Muted>Photo attachments are coming soon.</Muted>

        <Button
          label="Send to my partner"
          onPress={submit}
          disabled={!title.trim()}
          loading={log.isPending}
        />
      </ScrollView>
    </Screen>
  );
}

function Chips<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View className="flex-row flex-wrap gap-2">
      {options.map((option) => (
        <Pressable
          key={String(option)}
          accessibilityRole="button"
          accessibilityState={{ selected: option === value }}
          onPress={() => onChange(option)}
          className={`rounded-full px-4 py-2 ${option === value ? 'bg-cocoa-600' : 'bg-cocoa-100'}`}
        >
          <Text className={option === value ? 'text-white' : 'text-cocoa-800'}>
            {String(option)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
