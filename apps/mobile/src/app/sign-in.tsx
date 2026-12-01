import * as AppleAuthentication from 'expo-apple-authentication';
import { useEffect, useState } from 'react';
import { Alert, Platform, Text, View } from 'react-native';

import { Button, Screen } from '@/components/ui';
import { signInAsDemoUser, signInWithApple } from '@/features/auth/signIn';
import { friendlyError } from '@/lib/errors';

export default function SignInScreen() {
  const [appleAvailable, setAppleAvailable] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'ios') {
      void AppleAuthentication.isAvailableAsync().then(setAppleAvailable);
    }
  }, []);

  const run = (fn: () => Promise<void>) => async () => {
    try {
      await fn();
    } catch (error) {
      // The user closing the Apple sheet is not an error worth showing.
      if ((error as { code?: string }).code === 'ERR_REQUEST_CANCELED') return;
      Alert.alert('Sign-in failed', friendlyError(error));
    }
  };

  return (
    <Screen>
      <View className="flex-1 justify-center gap-4">
        <Text className="text-center text-5xl">🍫</Text>
        <Text className="text-center text-3xl font-bold text-cocoa-800 dark:text-cocoa-100">
          Brownie Points
        </Text>
        <Text className="mb-6 text-center text-cocoa-600 dark:text-cocoa-200">
          Celebrate the little things. Earn brownies. Spend them in the Bakery.
        </Text>

        {appleAvailable ? (
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
            buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
            cornerRadius={12}
            style={{ height: 48 }}
            onPress={run(signInWithApple)}
          />
        ) : (
          <Text className="text-center text-cocoa-400">
            Sign in with Apple needs an iOS development build.
          </Text>
        )}

        {__DEV__ ? (
          <View className="mt-8 gap-2">
            <Text className="text-center text-xs uppercase text-cocoa-400">
              Local dev (seed users)
            </Text>
            <Button
              label="Continue as Alex"
              variant="secondary"
              onPress={run(() => signInAsDemoUser('alex@example.com'))}
            />
            <Button
              label="Continue as Bailey"
              variant="secondary"
              onPress={run(() => signInAsDemoUser('bailey@example.com'))}
            />
          </View>
        ) : null}
      </View>
    </Screen>
  );
}
