import { create } from 'zustand';

import { useAuthStore } from '@/lib/auth-store';
import { supabase } from '@/lib/supabase';
import { type AnalysisInput, type AnalysisResult, type AnalysisType, analyzeProfile } from './gemini-analysis';

interface AnalysisState {
  cache: Partial<Record<AnalysisType, AnalysisResult>>;
  lastUpdated: Partial<Record<AnalysisType, string>>;
  /** The photo the user actually analyzed, per type — shown in the result and
   *  reused as the main photo when jumping to the generation flow. */
  analyzedPhotos: Partial<Record<AnalysisType, string>>;
  /** Locked = analysis was run but result is censured until user upgrades or invites. */
  lockedTypes: Partial<Record<AnalysisType, boolean>>;
  isRunning: AnalysisType | null;
  error: string | null;
  /** Indicates whether the paywall should be shown for a specific type. */
  paywallForType: AnalysisType | null;

  loadAll: () => Promise<void>;
  runAnalysis: (type: AnalysisType, photoUri: string) => Promise<AnalysisResult>;
  isTypeLocked: (type: AnalysisType) => boolean;
  unlockType: (type: AnalysisType) => void;
  showPaywall: (type: AnalysisType) => void;
  hidePaywall: () => void;
  clearError: () => void;
}

export const useAnalysisStore = create<AnalysisState>((set, get) => ({
  cache: {},
  lastUpdated: {},
  analyzedPhotos: {},
  lockedTypes: {},
  isRunning: null,
  error: null,
  paywallForType: null,

  clearError: () => set({ error: null }),

  isTypeLocked: (type) => Boolean(get().lockedTypes[type]),

  unlockType: (type) =>
    set((s) => ({ lockedTypes: { ...s.lockedTypes, [type]: false } })),

  showPaywall: (type) => set({ paywallForType: type }),
  hidePaywall: () => set({ paywallForType: null }),

  loadAll: async () => {
    const { session, user } = useAuthStore.getState();
    if (!session || !user) return;

    const role = user.active_role ?? 'madame';

    const { data, error } = await supabase
      .from('analyses')
      .select('*')
      .eq('user_id', session.user.id)
      .eq('role', role)
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('[analysis] loadAll error:', error);
      return;
    }

    const cache: Partial<Record<AnalysisType, AnalysisResult>> = {};
    const lastUpdated: Partial<Record<AnalysisType, string>> = {};

    // Take the most recent entry per type
    for (const row of data ?? []) {
      const type = row.type as AnalysisType;
      if (!cache[type]) {
        cache[type] = { type, data: row.result } as AnalysisResult;
        lastUpdated[type] = row.created_at;
      }
    }

    set({ cache, lastUpdated });
  },

  runAnalysis: async (type: AnalysisType, photoUri: string) => {
    const { cache } = get();

    // Remember the photo the user analyzed so we can show it on the result
    // screen and reuse it in the generation flow.
    set((s) => ({ analyzedPhotos: { ...s.analyzedPhotos, [type]: photoUri } }));

    // Return cached result if available
    if (cache[type]) return cache[type]!;

    const { session, user } = useAuthStore.getState();
    if (!session || !user) throw new Error('Please log in to run analysis');

    // Paywall: out of credits → run analysis anyway, but mark result as locked.
    const isOutOfCredits = user.analyses_remaining <= 0;

    set({ isRunning: type, error: null });

    try {
      const role = user.active_role ?? 'madame';

      const input: AnalysisInput = { type, photoUri, role };
      const result = await analyzeProfile(input);

      // Upsert in Supabase (unique per user_id + role + type)
      const { error: upsertError } = await supabase
        .from('analyses')
        .upsert(
          {
            user_id: session.user.id,
            role,
            type,
            result: result.data,
          },
          { onConflict: 'user_id,role,type' },
        );

      if (upsertError) throw upsertError;

      // Consume credit only if user has any. If locked, don't decrement.
      if (!isOutOfCredits) {
        await supabase.rpc('consume_analysis', { p_user_id: session.user.id });
        await supabase.rpc('bump_glow_up_score', { p_user_id: session.user.id, p_delta: 5 });
        await useAuthStore.getState().refreshUser();
      }

      const now = new Date().toISOString();
      set((s) => ({
        isRunning: null,
        cache: { ...s.cache, [type]: result },
        lastUpdated: { ...s.lastUpdated, [type]: now },
        lockedTypes: { ...s.lockedTypes, [type]: isOutOfCredits },
        paywallForType: isOutOfCredits ? type : null,
      }));

      return result;
    } catch (e: any) {
      console.error('[analysis] runAnalysis failed:', e);
      set({ isRunning: null, error: e?.message ?? 'Analysis failed. Please try again.' });
      throw e;
    }
  },
}));
