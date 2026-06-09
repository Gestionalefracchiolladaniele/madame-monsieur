import { router } from 'expo-router';

import { useGenerationStore } from '@/features/generation/generation-store';

/**
 * Jump to the Home generation flow with everything prefilled: the ready-made
 * prompt, the free-form "All" macro, and (when available) the same photo the
 * user just analyzed — so the user only has to tap GENERATE.
 *
 * We set the store directly (instead of passing the prompt/photo through URL
 * params) because the photo URI can be long, and this guarantees mainPhoto is
 * populated before the Home screen mounts.
 */
export function gotoHomeWithPrompt(category: string, prompt: string, photoUri?: string | null) {
  useGenerationStore.getState().setDeeplinkPrompt(category, prompt, photoUri);
  router.push({ pathname: '/(tabs)/home' });
}
