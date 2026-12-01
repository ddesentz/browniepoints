import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';

import { supabase } from '@/lib/supabase';

/**
 * Native Sign in with Apple -> Supabase `signInWithIdToken`.
 * Requires an iOS dev/production build (not Expo Go) and the Apple provider enabled in Supabase
 * with the app's bundle identifier as client ID.
 */
export async function signInWithApple(): Promise<void> {
  const rawNonce = Crypto.randomUUID();
  const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);

  const credential = await AppleAuthentication.signInAsync({
    requestedScopes: [
      AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
      AppleAuthentication.AppleAuthenticationScope.EMAIL,
    ],
    nonce: hashedNonce,
  });
  if (!credential.identityToken) throw new Error('Apple did not return an identity token.');

  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: 'apple',
    token: credential.identityToken,
    nonce: rawNonce,
  });
  if (error) throw error;

  // Apple only shares the user's name on the very first authorization; save it while we can.
  const name = [credential.fullName?.givenName, credential.fullName?.familyName]
    .filter(Boolean)
    .join(' ');
  if (name && data.user) {
    await supabase.from('profiles').update({ display_name: name }).eq('id', data.user.id);
  }
}

/** Local-dev only: sign in as a seeded demo user (see supabase/seed.sql). */
export async function signInAsDemoUser(email: 'alex@example.com' | 'bailey@example.com') {
  const { error } = await supabase.auth.signInWithPassword({ email, password: 'brownies' });
  if (error) throw error;
}
