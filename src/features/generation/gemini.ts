import type { GenderRole } from '@/types';
import { geminiFetch } from './gemini-rest';

const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY!;
// Cheaper/faster model for the text-only prompt rewrite.
const GEMINI_MODEL = 'gemini-2.5-flash-lite';

export interface OptimizePromptInput {
  userPrompt: string;
  category: string;
  subcategory?: string;
  role: GenderRole;
  /** What the edit should stay focused on, given the selected category. */
  focusHint?: string;
  /** True for the free-form "Mix / All" macro: allow combining many changes. */
  freeForm?: boolean;
  profileContext?: {
    season?: string;
    bodyType?: string;
    glowUpGoals?: string[];
  };
}

export async function optimizePrompt(input: OptimizePromptInput): Promise<string> {
  const { userPrompt, category, subcategory, role, focusHint, freeForm, profileContext } = input;

  const contextParts: string[] = [];
  if (profileContext?.season) contextParts.push(`Color season: ${profileContext.season}`);
  if (profileContext?.bodyType) contextParts.push(`Body type: ${profileContext.bodyType}`);
  if (profileContext?.glowUpGoals?.length) {
    contextParts.push(`Style goals: ${profileContext.glowUpGoals.join(', ')}`);
  }

  const focusLine = freeForm
    ? `The user may request several changes at once (e.g. hair, outfit, tattoos). Describe ONLY the changes they explicitly asked for; do not invent extra edits.`
    : focusHint
      ? `The edit must affect STRICTLY: ${focusHint}. Describe only that change.`
      : '';

  // The prompt feeds an in-place photo EDITOR, not a scene generator. So the
  // optimized prompt must describe only the change to apply to the existing
  // photo — never re-describe the person, background, pose or lighting (those
  // are locked downstream). This keeps absolute loyalty to the source photo.
  const systemContext = `You are an expert beauty AI consultant for the Madame & Monsieur app.
Rewrite the user's request as a precise instruction for an IN-PLACE photo editor that will modify an existing real photo of a real person.
Style sensibility: ${role === 'madame' ? 'feminine, elegant' : 'masculine, refined'}.
Category: ${category}${subcategory ? ` / ${subcategory}` : ''}.
${focusLine}
${contextParts.length ? `User profile context (use only if relevant): ${contextParts.join('. ')}.` : ''}
Rules for the output instruction:
- Describe ONLY the requested change (its shape, color, material, placement, finish), realistically.
- Do NOT describe or alter the person's face, identity, body, POSE, stance, framing, background, camera or lighting — those must stay EXACTLY as in the original photo (same person, same pose).
- For clothing/outfit changes: the new garment must fit the body in its CURRENT pose; never imply re-posing or a new stance.
- Do NOT add beautification, makeup, retouching or any unrequested change.
- Make the change blend naturally with the existing photo (lighting, perspective, skin/material).
Output: only the final edit instruction, in English, max 120 words. No preamble, no explanations.`;

  // REST call via the shared helper (abort timeout + retry on 503/429/…). The
  // legacy @google/generative-ai SDK could hang forever on RN/web with no way to
  // abort — that was a cause of the generation getting stuck "forever". If the
  // rewrite fails for any reason, fall back to the user's raw prompt so the
  // generation still proceeds instead of blocking.
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
    const json = await geminiFetch({
      url,
      apiKey: GEMINI_API_KEY,
      label: 'prompt optimization',
      timeoutMs: 30_000,
      body: {
        contents: [
          {
            role: 'user',
            parts: [{ text: systemContext }, { text: `User request: "${userPrompt}"` }],
          },
        ],
      },
    });
    const text: string | undefined = json?.candidates?.[0]?.content?.parts
      ?.map((p: { text?: string }) => p?.text ?? '')
      .join('')
      .trim();
    return text || userPrompt;
  } catch (e) {
    console.warn('[gemini] optimizePrompt failed, using raw prompt:', e);
    return userPrompt;
  }
}
