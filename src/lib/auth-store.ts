import type { Session } from '@supabase/supabase-js';
import { create } from 'zustand';
import { useShallow } from 'zustand/react/shallow';

import type { GenderRole, SubscriptionTier, User } from '@/types';
import { supabase } from './supabase';

interface AuthState {
  session: Session | null;
  user: User | null;
  isLoading: boolean;
  /**
   * True while the onboarding flow is finalizing (between "Start your Glow Up" tap and
   * SubscriptionModal closure). The root auth listener honors this flag and skips
   * the routing redirect to /(tabs)/home, preventing the modal from being unmounted mid-flow.
   */
  onboardingInProgress: boolean;
  setSession: (session: Session | null) => void;
  setUser: (user: User | null) => void;
  setLoading: (v: boolean) => void;
  setOnboardingInProgress: (v: boolean) => void;
  signOut: () => Promise<void>;
  hydrateAuth: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateUser: (updates: Partial<User>) => Promise<void>;
}

const ACCOUNT_FIELDS: ReadonlyArray<keyof User> = [
  'email',
  'active_role',
  'subscription_tier',
  'generations_remaining',
  'analyses_remaining',
  'referral_code',
  'referral_total',
  'referral_available',
];

const PROFILE_FIELDS: ReadonlyArray<keyof User> = [
  'name',
  'avatar_url',
  'date_of_birth',
  'onboarding_interests',
  'onboarding_style',
  'onboarding_goal',
  'glow_up_score',
  'role_completed',
];

async function loadActiveProfile(userId: string): Promise<User | null> {
  const { data } = await supabase
    .from('v_active_profile')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.user_id,
    email: data.email,
    active_role: data.active_role,
    subscription_tier: data.subscription_tier ?? 'free',
    generations_remaining: data.generations_remaining ?? 0,
    analyses_remaining: data.analyses_remaining ?? 0,
    referral_code: data.referral_code ?? null,
    referral_total: data.referral_total ?? 0,
    referral_available: data.referral_available ?? 0,
    name: data.name ?? null,
    avatar_url: data.avatar_url ?? null,
    date_of_birth: data.date_of_birth ?? null,
    onboarding_interests: data.onboarding_interests ?? [],
    onboarding_style: data.onboarding_style ?? null,
    onboarding_goal: data.onboarding_goal ?? null,
    glow_up_score: data.glow_up_score ?? 0,
    role_completed: data.role_completed ?? false,
    created_at: data.created_at,
  };
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  user: null,
  isLoading: true,
  onboardingInProgress: false,

  setSession: (session) => set({ session }),
  setUser: (user) => set({ user }),
  setLoading: (v) => set({ isLoading: v }),
  setOnboardingInProgress: (v) => set({ onboardingInProgress: v }),

  signOut: async () => {
    await supabase.auth.signOut();
    set({ session: null, user: null });
  },

  hydrateAuth: async () => {
    set({ isLoading: true });
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      const profile = await loadActiveProfile(session.user.id);
      set({ session, user: profile });
    }
    set({ isLoading: false });
  },

  refreshUser: async () => {
    const { session } = get();
    if (!session) return;
    const profile = await loadActiveProfile(session.user.id);
    set({ user: profile });
  },

  updateUser: async (updates) => {
    const { session, user } = get();
    if (!session) throw new Error('Sessione non trovata');

    const accountPatch: Record<string, unknown> = {};
    const profilePatch: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(updates)) {
      if ((ACCOUNT_FIELDS as readonly string[]).includes(key)) {
        accountPatch[key] = value;
      } else if ((PROFILE_FIELDS as readonly string[]).includes(key)) {
        profilePatch[key] = value;
      }
    }

    if (Object.keys(accountPatch).length > 0) {
      const { error } = await supabase
        .from('users')
        .update(accountPatch)
        .eq('id', session.user.id);
      if (error) throw error;
    }

    if (Object.keys(profilePatch).length > 0) {
      const role = (updates.active_role ?? user?.active_role ?? 'madame') as GenderRole;
      const { error } = await supabase
        .from('user_role_profiles')
        .upsert(
          { user_id: session.user.id, role, ...profilePatch },
          { onConflict: 'user_id,role' },
        );
      if (error) throw error;
    }

    const refreshed = await loadActiveProfile(session.user.id);
    set({ user: refreshed });
  },
}));

export const useAuth = () =>
  useAuthStore(
    useShallow((s) => ({
      session: s.session,
      user: s.user,
      isLoading: s.isLoading,
      signOut: s.signOut,
    })),
  );

export const useAuthActions = () =>
  useAuthStore(
    useShallow((s) => ({
      setSession: s.setSession,
      setUser: s.setUser,
      hydrateAuth: s.hydrateAuth,
      refreshUser: s.refreshUser,
      updateUser: s.updateUser,
    })),
  );

export const useIsOnboarded = (): boolean =>
  useAuthStore((s) => s.user?.role_completed === true);

export const useActiveRole = (): GenderRole =>
  useAuthStore((s) => s.user?.active_role ?? 'madame');

export const useSubscription = (): SubscriptionTier =>
  useAuthStore((s) => s.user?.subscription_tier ?? 'free');
