import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { T } from '@/lib/tokens';

import { SubscriptionModal } from '@/components/SubscriptionModal';
import { AvatarStep } from '@/features/onboarding/steps/AvatarStep';
import { GoalStep } from '@/features/onboarding/steps/GoalStep';
import { InterestsStep } from '@/features/onboarding/steps/InterestsStep';
import { ReferralStep } from '@/features/onboarding/steps/ReferralStep';
import { RoleStep } from '@/features/onboarding/steps/RoleStep';
import { StyleStep } from '@/features/onboarding/steps/StyleStep';
import { markRoleOnboardedExternal } from '@/features/role-provider/RoleProvider';
import { useAuthStore } from '@/lib/auth-store';
import { notify } from '@/lib/dialog';
import { supabase } from '@/lib/supabase';
import { uploadToSupabaseStorage } from '@/lib/storage';
import type { GenderRole } from '@/types';

type Step = 0 | 1 | 2 | 3 | 4 | 5;

const INTEREST_LABEL_TO_KEY: Record<string, string> = {
  Hair: 'hair',
  Makeup: 'makeup',
  Outfit: 'outfit',
  Skincare: 'skincare',
  Color: 'color',
  Tattoos: 'tattoos',
  Eyewear: 'eyewear',
  Everything: 'everything',
};

export default function OnboardingScreen() {
  const session = useAuthStore((s) => s.session);
  const userActiveRole = useAuthStore((s) => s.user?.active_role ?? 'madame');
  const params = useLocalSearchParams<{ fromRoleSwitch?: string; role?: string }>();
  const fromRoleSwitch = params.fromRoleSwitch === '1' || params.fromRoleSwitch === 'true';
  // The target role for a role-switch is passed explicitly (active_role in the
  // DB is NOT changed until onboarding completes), falling back to the store.
  const switchRole: GenderRole =
    params.role === 'madame' || params.role === 'monsieur' ? params.role : userActiveRole;

  // From role-switch: skip the role-pick step (role is already chosen by the user via Settings).
  const [step, setStep] = useState<Step>(fromRoleSwitch ? 1 : 0);
  const [role, setRole] = useState<GenderRole>(fromRoleSwitch ? switchRole : 'madame');
  const [name, setName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [interests, setInterests] = useState<string[]>([]);
  const [styleChoice, setStyleChoice] = useState<string>('');
  const [goalChoice, setGoalChoice] = useState<string>('');
  const [pendingRedirect, setPendingRedirect] = useState<null | (() => void)>(null);
  const [showSubscription, setShowSubscription] = useState(false);

  const handleRoleSelect = (r: GenderRole) => {
    setRole(r);
    setStep(1);
  };

  const handleBack = () => {
    if (step === 0) return;
    // Role-switch onboarding starts at step 1 → going back from step 1 = leave onboarding.
    if (fromRoleSwitch && step === 1) {
      router.back();
      return;
    }
    // Role-switch skips the referral step (2), so step 3 should go back to 1.
    if (fromRoleSwitch && step === 3) {
      setStep(1);
      return;
    }
    setStep((step - 1) as Step);
  };

  const [referralCodeInput, setReferralCodeInput] = useState<string | null>(null);

  const handleAvatarNext = (n: string, dob: string, uri?: string) => {
    setName(n);
    setDateOfBirth(dob);
    if (uri) setAvatarUri(uri);
    // Referral belongs to the ACCOUNT, not the role. When onboarding a second
    // role (role switch), skip the referral step entirely so it can't be
    // entered/applied again — preventing referral farming across roles.
    setStep(fromRoleSwitch ? 3 : 2);
  };

  // Step 2 = Referral (after Avatar). Capture code and continue to Interests.
  const handleReferralNext = (code: string | null) => {
    setReferralCodeInput(code);
    setStep(3);
  };

  const handleInterestsNext = (sel: string[]) => {
    setInterests(sel);
    setStep(4);
  };

  const handleStyleNext = (s: string) => {
    setStyleChoice(s);
    setStep(5);
  };

  const handleGoalNext = (g: string) => {
    setGoalChoice(g);
    // Pass goal directly: setState is async, reading goalChoice here would be stale.
    handleFinish(referralCodeInput, g);
  };

  const handleFinish = async (referralCode: string | null, goalOverride?: string) => {
    const goal = goalOverride ?? goalChoice ?? '';
    console.log('[onboarding] handleFinish', { role, name, dateOfBirth, interests, styleChoice, goal, referralCode });
    // Block the root auth listener from redirecting while we open the SubscriptionModal.
    useAuthStore.getState().setOnboardingInProgress(true);
    try {
      if (!session) throw new Error('Session missing — please log in again');

      // Note: we do NOT pre-validate the session with getUser() here — that
      // network round-trip can fail/hang on web and wrongly sign the user out
      // mid-onboarding. Instead we let the upsert run and handle the specific
      // stale-session case (FK error 23503) in the catch block below.
      const interestKeys = interests.map((i) => INTEREST_LABEL_TO_KEY[i] ?? i.toLowerCase());

      // Upload the avatar, but never let a slow/failed upload block onboarding
      // completion. If it errors or times out, save the profile without it.
      let avatarUrl: string | null = null;
      if (avatarUri) {
        try {
          console.log('[onboarding] uploading avatar…');
          avatarUrl = await Promise.race([
            uploadToSupabaseStorage(
              'user-photos',
              avatarUri,
              `${session.user.id}/${role}/avatar.jpg`,
            ),
            new Promise<string>((_, reject) =>
              setTimeout(() => reject(new Error('avatar upload timeout')), 20_000),
            ),
          ]);
        } catch (upErr) {
          console.warn('[onboarding] avatar upload skipped:', upErr);
        }
      }

      console.log('[onboarding] avatar step done (url=', avatarUrl, '), upserting users row…');

      // 1) Account-level: ensure users row exists + set active_role and role_completed.
      const { error: userErr } = await supabase
        .from('users')
        .upsert(
          {
            id: session.user.id,
            email: session.user.email ?? null,
            active_role: role,
            role_completed: true,
          },
          { onConflict: 'id' },
        );
      if (userErr) throw userErr;

      console.log('[onboarding] users row ok, upserting role profile for', role);

      // 2) Per-role profile: upsert in user_role_profiles for THIS role.
      const finalName = name || session.user.user_metadata?.full_name || session.user.email?.split('@')[0] || null;
      const { error: profileErr } = await supabase
        .from('user_role_profiles')
        .upsert(
          {
            user_id: session.user.id,
            role,
            name: finalName,
            avatar_url: avatarUrl,
            date_of_birth: dateOfBirth || null,
            onboarding_interests: interestKeys,
            onboarding_style: styleChoice || null,
            onboarding_goal: goal,
            role_completed: true,
          },
          { onConflict: 'user_id,role' },
        );
      if (profileErr) throw profileErr;

      console.log('[onboarding] role profile saved ✓');

      // Apply referral code if provided (best-effort, errors are non-blocking).
      if (referralCode && /^\d{6}$/.test(referralCode)) {
        try {
          const { error: refErr } = await supabase.rpc('apply_referral', {
            p_user_id: session.user.id,
            p_code: referralCode,
          });
          if (refErr) {
            console.warn('[onboarding] referral apply failed:', refErr);
          }
        } catch (refE) {
          console.warn('[onboarding] referral apply exception:', refE);
        }
      }

      // Mark this role as fully onboarded so role switch knows it's ready.
      markRoleOnboardedExternal(session.user.id, role);

      // Decide where to navigate AFTER subscription modal closes.
      const goNext = () => {
        if (fromRoleSwitch) {
          router.replace('/(tabs)/impostazioni');
          return;
        }
        const lowerGoal = goal.toLowerCase();
        const wantsAnalysis =
          interestKeys.includes('skincare') ||
          lowerGoal.includes('personal style') ||
          lowerGoal.includes('find my');
        if (wantsAnalysis) {
          router.replace('/(tabs)/analisi');
        } else if (interestKeys.length === 1 && interestKeys[0] !== 'everything') {
          router.replace({ pathname: '/(tabs)/home', params: { category: interestKeys[0] } });
        } else {
          router.replace('/(tabs)/home');
        }
      };

      // Onboarding from role-switch: NO subscription modal (it's account-level
      // and already set). Navigate to settings, then refresh the store. We
      // redirect BEFORE refreshUser and keep onboardingInProgress true until
      // after navigation so the root auth listener can't race us to /home.
      if (fromRoleSwitch) {
        console.log('[onboarding] role-switch finish → redirect to settings');
        router.replace('/(tabs)/impostazioni');
        // Refresh + unblock the listener on the next tick, once navigation has
        // committed, so the listener (if it fires) no longer overrides us.
        setTimeout(() => {
          useAuthStore.getState().setOnboardingInProgress(false);
          useAuthStore.getState().refreshUser();
        }, 0);
        return;
      }

      // First-time onboarding: refresh now, then show the mandatory modal.
      await useAuthStore.getState().refreshUser();
      setPendingRedirect(() => goNext);
      setShowSubscription(true);
    } catch (e: any) {
      console.error('[onboarding] finish failed', e);
      useAuthStore.getState().setOnboardingInProgress(false);

      // 23503 = foreign key violation: the session's user id has no matching
      // auth.users row (typically a stale session after a DB reset).
      if (e?.code === '23503') {
        await supabase.auth.signOut();
        notify(
          'Session expired',
          'Your account session is out of date (the database may have been reset). Please sign in again.',
        );
        router.replace('/');
        return;
      }

      notify('Error', e?.message ?? 'Could not complete setup');
    }
  };

  // Back arrow visible from step 1 onward.
  const showBack = step > 0;
  // Role-switch skips the account-level referral step → 4 steps instead of 5.
  const stepTotal = fromRoleSwitch ? 4 : 5;

  return (
    <View style={styles.screen}>
      {step === 0 && <RoleStep onSelect={handleRoleSelect} />}
      {step === 1 && (
        <AvatarStep
          role={role}
          onNext={handleAvatarNext}
          stepNumber={1}
          stepTotal={stepTotal}
        />
      )}
      {step === 2 && (
        <ReferralStep
          role={role}
          avatarUri={avatarUri}
          name={name}
          onFinish={handleReferralNext}
        />
      )}
      {step === 3 && (
        <InterestsStep
          role={role}
          onNext={handleInterestsNext}
          stepNumber={fromRoleSwitch ? 2 : 3}
          stepTotal={stepTotal}
        />
      )}
      {step === 4 && (
        <StyleStep
          role={role}
          onNext={handleStyleNext}
          stepNumber={fromRoleSwitch ? 3 : 4}
          stepTotal={stepTotal}
        />
      )}
      {step === 5 && (
        <GoalStep
          role={role}
          onFinish={handleGoalNext}
          stepNumber={fromRoleSwitch ? 4 : 5}
          stepTotal={stepTotal}
        />
      )}

      {showBack && (
        <Pressable
          onPress={handleBack}
          style={styles.backArrowBtn}
          hitSlop={16}
          accessibilityLabel="Go back"
        >
          <Svg width={13} height={13} viewBox="0 0 24 24" fill="none">
            <Path d="M15 18l-6-6 6-6" stroke={T.gold} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </Pressable>
      )}

      <SubscriptionModal
        visible={showSubscription}
        mandatory
        role={role}
        onClose={() => {
          setShowSubscription(false);
          useAuthStore.getState().setOnboardingInProgress(false);
          pendingRedirect?.();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0A0818',
  },
  backArrowBtn: {
    // Sits BELOW the "01 / 04" step numbers, vertically aligned with the
    // progress bar segments (badge ≈ top 64, progress row ≈ +26 below).
    // left:9 keeps it in the left margin, just before the first bar (which
    // starts at paddingHorizontal:28), so it never overlaps the bars.
    position: 'absolute',
    top: 31,
    left: 22,
    padding: 4,
    zIndex: 100,
  },
});
