import { router } from 'expo-router';
import React, { createContext, useContext, useEffect, useState } from 'react';

import { confirm, notify } from '@/lib/dialog';
import { useAuthStore } from '@/lib/auth-store';
import { supabase } from '@/lib/supabase';
import { T } from '@/lib/tokens';
import type { GenderRole } from '@/types';

interface RoleContextValue {
  role: GenderRole;
  setRole: (r: GenderRole) => Promise<void>;
  /** True while a role switch is being committed (UPDATE users + refresh in flight). */
  isSwitching: boolean;
  isMadame: boolean;
  isMonsieur: boolean;
  accent: string;
  accent2: string;
  glow: string;
  glowStrong: string;
  rgb: string;
  gradient: [string, string];
  bg: string;
}

/**
 * Wrap a promise so it always settles within `ms`. Prevents a hung network
 * call (e.g. expired session, no connectivity) from leaving `isSwitching`
 * stuck on `true` forever — which is what showed "Switching…" indefinitely.
 */
function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out after ${ms / 1000}s`)), ms),
    ),
  ]);
}

const SWITCH_TIMEOUT_MS = 10_000;

const RoleContext = createContext<RoleContextValue>({
  role: 'madame',
  setRole: async () => {},
  isSwitching: false,
  isMadame: true,
  isMonsieur: false,
  accent: T.madame.accent,
  accent2: T.madame.accent2,
  glow: T.madame.glow,
  glowStrong: T.madame.glowStrong,
  rgb: T.madame.rgb,
  gradient: T.madame.gradient,
  bg: T.madame.bg,
});

async function isRoleProfileCompleted(userId: string, role: GenderRole): Promise<boolean> {
  const { data, error } = await supabase
    .from('user_role_profiles')
    .select('role_completed')
    .eq('user_id', userId)
    .eq('role', role)
    .maybeSingle();
  if (error) {
    // Surface the reason instead of silently treating it as "not completed".
    console.warn('[role] isRoleProfileCompleted query error:', error);
    throw error;
  }
  return data?.role_completed === true;
}

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const userId = useAuthStore((s) => s.user?.id);
  const activeRole = useAuthStore((s) => s.user?.active_role ?? 'madame');
  const refreshUser = useAuthStore((s) => s.refreshUser);
  const [localRole, setLocalRole] = useState<GenderRole>(activeRole);
  const [isSwitching, setIsSwitching] = useState(false);

  // Keep local role mirror in sync when the store changes (e.g. after refreshUser).
  useEffect(() => {
    setLocalRole(activeRole);
  }, [activeRole]);

  const role = localRole;
  const tok = T[role];

  /** Commit active_role to the DB and re-hydrate the store, bounded by a timeout. */
  const commitRoleSwitch = async (r: GenderRole) => {
    // Wrap the Supabase query in a real Promise (the query builder is a
    // thenable, not a Promise, so it can't go straight into Promise.race).
    const { error } = await withTimeout(
      (async () => supabase.from('users').update({ active_role: r }).eq('id', userId!))(),
      SWITCH_TIMEOUT_MS,
      'Role update',
    );
    if (error) throw error;

    // Refresh the store BEFORE flipping the local mirror, so the UI only shows
    // the new role once `user.active_role` reflects the DB.
    await withTimeout(Promise.resolve(refreshUser()), SWITCH_TIMEOUT_MS, 'Profile refresh');
    setLocalRole(r);
  };

  const setRole = async (r: GenderRole) => {
    if (r === localRole) return;
    if (!userId) {
      setLocalRole(r);
      return;
    }
    if (isSwitching) return; // Ignore taps while a previous switch is still committing.

    setIsSwitching(true);
    try {
      // isRoleProfileCompleted already returns a real Promise (it's an async
      // function), so it can go straight into Promise.race.
      const completed = await withTimeout(
        isRoleProfileCompleted(userId, r),
        SWITCH_TIMEOUT_MS,
        'Role lookup',
      );

      if (!completed) {
        // Target role has no profile yet → ask the user to onboard it.
        // Release the spinner while the confirm dialog is open.
        setIsSwitching(false);
        const label = r === 'madame' ? 'Madame' : 'Monsieur';
        const wantsSetup = await confirm(
          `Set up ${label}`,
          `You haven't set up the ${label} profile yet. Complete a quick setup to start using it.`,
          'Set up',
        );
        if (!wantsSetup) return;

        // IMPORTANT: do NOT change active_role in the DB yet. If we did and the
        // user pressed Back, Settings would show the new (empty) role. Instead
        // pass the target role to onboarding as a param; active_role is only
        // committed once onboarding finishes and saves the profile (handleFinish
        // upserts active_role). So Back from onboarding keeps the original role.
        router.push({ pathname: '/onboarding', params: { fromRoleSwitch: '1', role: r } });
        return;
      }

      // Target role already onboarded → commit switch, then refresh.
      await commitRoleSwitch(r);
    } catch (e: any) {
      console.warn('[role] switch failed:', e);
      notify('Error', e?.message ?? 'Could not switch role');
    } finally {
      // Guarantee the spinner is always released, even on timeout/throw.
      setIsSwitching(false);
    }
  };

  return (
    <RoleContext.Provider
      value={{
        role,
        setRole,
        isSwitching,
        isMadame: role === 'madame',
        isMonsieur: role === 'monsieur',
        accent: tok.accent,
        accent2: tok.accent2,
        glow: tok.glow,
        glowStrong: tok.glowStrong,
        rgb: tok.rgb,
        gradient: tok.gradient,
        bg: tok.bg,
      }}
    >
      {children}
    </RoleContext.Provider>
  );
}

export const useRole = () => useContext(RoleContext);

/**
 * Legacy: kept for compatibility with onboarding.tsx import.
 * No-op now that `user_role_profiles.role_completed` is the source of truth.
 */
export function markRoleOnboardedExternal(_userId: string, _role: GenderRole) {
  // No-op.
}
