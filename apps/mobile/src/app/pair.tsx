import { useState } from 'react';
import { Alert, Text, TextInput, View } from 'react-native';

import { Button, Muted, Screen } from '@/components/ui';
import { usePairing } from '@/features/profile/api';
import { friendlyError } from '@/lib/errors';
import { supabase } from '@/lib/supabase';

// Shown after sign-in until the user belongs to a couple. Creating a couple pairs you
// immediately (as its first member) and reveals the invite code in Profile for your partner.
export default function PairScreen() {
  const { create, join } = usePairing();
  const [code, setCode] = useState('');
  const onError = (error: Error) => Alert.alert('Pairing failed', friendlyError(error));

  return (
    <Screen title="Pair up">
      <View className="gap-6">
        <View className="gap-2">
          <Text className="text-lg font-semibold text-cocoa-800 dark:text-cocoa-100">
            Have an invite code?
          </Text>
          <TextInput
            value={code}
            onChangeText={setCode}
            autoCapitalize="characters"
            autoCorrect={false}
            placeholder="ABCD2345"
            className="rounded-xl bg-white px-4 py-3 text-lg tracking-widest dark:bg-cocoa-800 dark:text-white"
          />
          <Button
            label="Join my partner"
            disabled={code.trim().length < 6}
            loading={join.isPending}
            onPress={() => join.mutate(code, { onError })}
          />
        </View>

        <View className="gap-2">
          <Text className="text-lg font-semibold text-cocoa-800 dark:text-cocoa-100">
            Starting fresh?
          </Text>
          <Muted>Create a couple, then share the invite code from your Profile tab.</Muted>
          <Button
            label="Create our couple"
            variant="secondary"
            loading={create.isPending}
            onPress={() => create.mutate(undefined, { onError })}
          />
        </View>

        <Button label="Sign out" variant="danger" onPress={() => void supabase.auth.signOut()} />
      </View>
    </Screen>
  );
}
