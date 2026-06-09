import '../global.css';

import * as SplashScreen from 'expo-splash-screen';
import { router, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useAuthStore } from '@/lib/auth-store';
import { supabase } from '@/lib/supabase';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const setSession = useAuthStore((s) => s.setSession);
  const setUser = useAuthStore((s) => s.setUser);
  const setLoading = useAuthStore((s) => s.setLoading);
  const isLoading = useAuthStore((s) => s.isLoading);
  const didInit = useRef(false);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      // Only handle navigation on first session bootstrap and explicit sign in/out.
      // TOKEN_REFRESHED and USER_UPDATED must NOT redirect — they fire during onboarding
      // and would race the SubscriptionModal showing.
      if (event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        setSession(session);
        return;
      }
      if (event === 'INITIAL_SESSION' && didInit.current) return;
      if (event === 'INITIAL_SESSION') didInit.current = true;

      setSession(session);

      if (!session) {
        setUser(null);
        setLoading(false);
        router.replace('/');
        return;
      }

      // Ensure row in users exists (trigger handle_new_user does this, but be safe).
      await supabase
        .from('users')
        .upsert({ id: session.user.id, email: session.user.email ?? '' }, { onConflict: 'id' });

      // Load merged active profile from view.
      const { data: profile } = await supabase
        .from('v_active_profile')
        .select('*')
        .eq('user_id', session.user.id)
        .maybeSingle();

      // While onboarding is being finalized (subscription modal open), do NOT redirect.
      // The onboarding screen itself decides where to go after the modal closes.
      const onboardingInProgress = useAuthStore.getState().onboardingInProgress;

      if (profile) {
        setUser({
          id: profile.user_id,
          email: profile.email,
          active_role: profile.active_role,
          subscription_tier: profile.subscription_tier ?? 'free',
          generations_remaining: profile.generations_remaining ?? 0,
          analyses_remaining: profile.analyses_remaining ?? 0,
          referral_code: profile.referral_code ?? null,
          referral_total: profile.referral_total ?? 0,
          referral_available: profile.referral_available ?? 0,
          name: profile.name ?? null,
          avatar_url: profile.avatar_url ?? null,
          date_of_birth: profile.date_of_birth ?? null,
          onboarding_interests: profile.onboarding_interests ?? [],
          onboarding_style: profile.onboarding_style ?? null,
          onboarding_goal: profile.onboarding_goal ?? null,
          glow_up_score: profile.glow_up_score ?? 0,
          role_completed: profile.role_completed ?? false,
          created_at: profile.created_at,
        });
        setLoading(false);
        if (onboardingInProgress) return;
        router.replace(profile.role_completed ? '/(tabs)/home' : '/onboarding');
        return;
      }

      setUser(null);
      setLoading(false);
      if (onboardingInProgress) return;
      router.replace('/onboarding');
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!isLoading) {
      SplashScreen.hideAsync();
    }
  }, [isLoading]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="profile" />
          <Stack.Screen name="analysis-photo/[type]" options={{ headerShown: false, gestureEnabled: false }} />
          <Stack.Screen name="category-advice/[sub]" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
