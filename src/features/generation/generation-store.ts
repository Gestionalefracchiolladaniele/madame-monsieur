import { Platform } from 'react-native';
import { create } from 'zustand';

function nanoid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

import { useAuthStore } from '@/lib/auth-store';
import { compressToJpeg } from '@/lib/image-compress';
import { uploadToSupabaseStorage } from '@/lib/storage';
import { supabase } from '@/lib/supabase';
import { getCategoryFocus, isFreeFormMacro, isMacroMixSub } from './categories';
import { optimizePrompt } from './gemini';
import { generateNanobana } from './nanobana';

export interface GenerationResult {
  id: string;
  imageUrl: string;
}

interface GenerationState {
  mainPhoto: string | null;
  referencePhotos: string[];
  prompt: string;
  activeCategory: string | null;
  activeSubcategory: string | null;
  activePreset: string | null;
  presetPrompt: string | null;
  isGenerating: boolean;
  lastResult: GenerationResult | null;
  error: string | null;

  setMainPhoto: (uri: string | null) => void;
  addReferencePhoto: (uri: string) => void;
  removeReferencePhoto: (index: number) => void;
  setPrompt: (p: string) => void;
  setCategory: (category: string | null, subcategory?: string | null) => void;
  setPreset: (label: string, prompt: string) => void;
  setDeeplinkPrompt: (category: string, prompt: string, photoUri?: string | null) => void;
  generate: () => Promise<void>;
  clearLastResult: () => void;
  reset: () => void;
}

const initialState = {
  mainPhoto: null,
  referencePhotos: [] as string[],
  prompt: '',
  activeCategory: null,
  activeSubcategory: null,
  activePreset: null,
  presetPrompt: null,
  isGenerating: false,
  lastResult: null,
  error: null,
};

export const useGenerationStore = create<GenerationState>((set, get) => ({
  ...initialState,

  setMainPhoto: (uri) => set({ mainPhoto: uri, lastResult: null }),

  addReferencePhoto: (uri) =>
    set((s) => ({
      referencePhotos: s.referencePhotos.length < 5 ? [...s.referencePhotos, uri] : s.referencePhotos,
    })),

  removeReferencePhoto: (index) =>
    set((s) => ({
      referencePhotos: s.referencePhotos.filter((_, i) => i !== index),
    })),

  setPrompt: (p) => set({ prompt: p, activePreset: null, presetPrompt: null }),

  setCategory: (category, subcategory) =>
    set({
      activeCategory: category,
      activeSubcategory: subcategory ?? null,
      activePreset: null,
      presetPrompt: null,
      prompt: '',
      lastResult: null,
    }),

  setPreset: (label, prompt) => set({ activePreset: label, prompt, presetPrompt: prompt }),

  // Route deeplinked prompts (e.g. from a category analysis "See it on me")
  // into the free-form "All" macro so the input is ready and GENERATE is
  // enabled immediately, regardless of the originating category. When the
  // analysis carried a photo, prefill it too so the user only has to tap
  // GENERATE — nothing left to fill in.
  setDeeplinkPrompt: (_category, prompt, photoUri) =>
    set((s) => ({
      activeCategory: 'all',
      activeSubcategory: null,
      activePreset: null,
      presetPrompt: null,
      prompt,
      mainPhoto: photoUri ?? s.mainPhoto,
      lastResult: null,
    })),

  generate: async () => {
    const { mainPhoto, referencePhotos, prompt, activeCategory, activeSubcategory, activePreset, presetPrompt } = get();

    if (!mainPhoto || !prompt || !activeCategory) {
      set({ error: 'Please select a photo and enter a prompt' });
      return;
    }

    const { session, user } = useAuthStore.getState();
    if (!session || !user) {
      set({ error: 'Please log in to generate' });
      return;
    }

    if (user.generations_remaining <= 0) {
      set({ error: 'No generations remaining. Please upgrade your plan.' });
      return;
    }

    set({ isGenerating: true, error: null, lastResult: null });

    // Safety watchdog: no matter what stalls (a hung upload, a wedged request),
    // the loading overlay must never stay up forever. After 130s we force-clear
    // the generating state and surface an error.
    let watchdogFired = false;
    const watchdog = setTimeout(() => {
      watchdogFired = true;
      set({ isGenerating: false, error: 'Generation took too long. Please try again.' });
    }, 130_000);

    try {
      const uid = session.user.id;

      // Upload main photo if it's a local URI
      let mainImageUri = mainPhoto;
      if (mainPhoto.startsWith('file://') || mainPhoto.startsWith('/')) {
        mainImageUri = await uploadToSupabaseStorage(
          'user-photos',
          mainPhoto,
          `${uid}/${nanoid()}.jpg`,
        );
      }

      // Upload reference photos if local
      const uploadedRefs = await Promise.all(
        referencePhotos.map(async (ref) => {
          if (ref.startsWith('file://') || ref.startsWith('/')) {
            return uploadToSupabaseStorage('reference-photos', ref, `${uid}/${nanoid()}.jpg`);
          }
          return ref;
        }),
      );

      // If a preset is selected, use its hardcoded prompt directly (skip Gemini).
      // Otherwise, optimize the user's custom prompt with Gemini.
      let optimized: string;
      if (activePreset && presetPrompt) {
        optimized = presetPrompt;
      } else {
        const profileContext = user.glow_up_score > 0
          ? { glowUpGoals: user.onboarding_interests ?? [] }
          : undefined;
        optimized = await optimizePrompt({
          userPrompt: prompt,
          category: activeCategory,
          subcategory: activeSubcategory ?? undefined,
          role: user.active_role ?? 'madame',
          focusHint: getCategoryFocus(activeCategory, activeSubcategory),
          // Allow combining multiple changes for the global "All" macro and for
          // any per-macro "Mix" subcategory (e.g. beard + hair within Hair & Face).
          freeForm: isFreeFormMacro(activeCategory) || isMacroMixSub(activeSubcategory),
          profileContext,
        });
      }

      // Call Nanobana. Pass the category/subcategory + free-form flag so the
      // identity-lock instruction is tailored to the selected area (hair,
      // tattoos, nails, clothing…) while keeping the photo 100% faithful.
      const { imageUrl } = await generateNanobana({
        mainImageUri,
        referenceImageUris: uploadedRefs,
        prompt: optimized,
        outputSize: tierToSize(user.subscription_tier),
        category: activeCategory,
        subcategory: activeSubcategory ?? undefined,
        freeForm: isFreeFormMacro(activeCategory) || isMacroMixSub(activeSubcategory),
      });

      // Compress the model's output (PNG, ~MBs) to JPEG ~0.85 before upload:
      // visually identical, but up to ~10× smaller in Supabase storage. Works on
      // both native (expo-image-manipulator) and web (canvas). Falls back to the
      // original on any failure, so it never blocks a generation.
      const compressedImageUrl = await compressToJpeg(imageUrl, 0.85);

      // Upload result to storage. The image is now a base64 data URI. On web,
      // uploadToSupabaseStorage reads a data:/blob: URI directly (via fetch), so
      // we pass it straight through. On native we go through a temp file
      // (expo-file-system, loaded lazily).
      const generatedPath = `${uid}/${nanoid()}.jpg`;
      let generatedPublicUrl = compressedImageUrl;
      try {
        if (Platform.OS === 'web') {
          generatedPublicUrl = await uploadToSupabaseStorage('generations', compressedImageUrl, generatedPath);
        } else {
          // compressToJpeg returns a data: URI on success; on a fallback it may
          // be the original data: URI from the model. Either way, handle data:,
          // local file:// and remote http(s) uniformly.
          if (compressedImageUrl.startsWith('file://') || compressedImageUrl.startsWith('/')) {
            generatedPublicUrl = await uploadToSupabaseStorage('generations', compressedImageUrl, generatedPath);
          } else {
            // eslint-disable-next-line @typescript-eslint/no-require-imports
            const FileSystem = require('expo-file-system/legacy');
            const tmpPath = `${FileSystem.cacheDirectory}gen_${nanoid()}.jpg`;
            if (compressedImageUrl.startsWith('data:')) {
              const base64 = compressedImageUrl.slice(compressedImageUrl.indexOf(',') + 1);
              await FileSystem.writeAsStringAsync(tmpPath, base64, {
                encoding: FileSystem.EncodingType.Base64,
              });
            } else {
              await FileSystem.downloadAsync(compressedImageUrl, tmpPath);
            }
            generatedPublicUrl = await uploadToSupabaseStorage('generations', tmpPath, generatedPath);
            await FileSystem.deleteAsync(tmpPath, { idempotent: true });
          }
        }
      } catch (uploadErr) {
        console.warn('[generation] result upload failed, using direct URL:', uploadErr);
      }

      // Save to Supabase. profile_match_score keeps a neutral value: the score
      // UI was removed (a random number is misleading), but the column stays.
      const { data: genRow, error: insertError } = await supabase
        .from('generations')
        .insert({
          user_id: uid,
          role: user.active_role ?? 'madame',
          category: activeCategory,
          subcategory: activeSubcategory,
          original_photo: mainImageUri,
          reference_photos: uploadedRefs,
          prompt: optimized,
          generated_photo: generatedPublicUrl,
          profile_match_score: 100,
          is_favorite: false,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      clearTimeout(watchdog);
      // If the watchdog already fired, the user has moved on — don't pop a stale
      // result over them.
      if (watchdogFired) return;

      // Show the result immediately. The credit consumption + user refresh are
      // fire-and-forget: a stalled RPC must NOT keep the loading overlay up or
      // hide an image that's already generated and saved.
      set({
        isGenerating: false,
        lastResult: {
          id: genRow.id,
          imageUrl: generatedPublicUrl,
        },
      });

      void (async () => {
        try {
          await supabase.rpc('consume_generation', { p_user_id: uid });
          await useAuthStore.getState().refreshUser();
        } catch (err) {
          console.warn('[generation] consume_generation failed:', err);
        }
      })();
    } catch (e: any) {
      console.error('[generation] generate failed:', e);
      clearTimeout(watchdog);
      if (watchdogFired) return;
      set({
        isGenerating: false,
        error: e?.message ?? 'Generation failed. Please try again.',
      });
    }
  },

  clearLastResult: () => set({ lastResult: null }),

  reset: () => set(initialState),
}));

function tierToSize(tier: string): '512' | '1024' | '2048' | '4096' {
  switch (tier) {
    case 'vip': return '4096';
    case 'pro': return '2048';
    case 'starter': return '1024';
    default: return '512';
  }
}
