import { Platform } from 'react-native';

import type { GenderRole } from '@/types';
import { geminiFetch } from '@/features/generation/gemini-rest';

const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY!;
// Text/vision analysis runs on the cheaper, faster Flash-Lite model.
const GEMINI_MODEL = 'gemini-2.5-flash-lite';
// Hard cap so a hung network request can never leave the UI stuck on the
// "Analyzing your photo..." overlay forever (see the infinite-loader bug).
const ANALYSIS_TIMEOUT_MS = 45_000;

export type AnalysisType = 'armocromia' | 'glow_up' | 'body_type' | 'skincare';

export interface ArmocromiaResult {
  season: 'spring' | 'summer' | 'autumn' | 'winter';
  subSeason: string;
  paletteTop: string[];
  paletteAvoid: string[];
  byArea: {
    makeup: string;
    hair: string;
    outfit: string;
    eyewear: string;
  };
}

export interface GlowUpResult {
  makeupDaily: string;
  makeupEvening: string;
  makeupProfessional: string;
  hairCuts: string[];
  hairColors: string[];
  outfitSilhouette: string;
  grooming?: string;
}

export interface BodyTypeResult {
  shape: 'rectangle' | 'pear' | 'hourglass' | 'inverted_triangle' | 'apple' | 'athletic';
  recommendedOutfits: string[];
  avoidOutfits: string[];
}

export interface SkincareResult {
  skinType: 'oily' | 'dry' | 'combination' | 'normal' | 'sensitive';
  routineMorning: string[];
  routineEvening: string[];
  keyIngredients: string[];
}

export type AnalysisResult =
  | { type: 'armocromia'; data: ArmocromiaResult }
  | { type: 'glow_up'; data: GlowUpResult }
  | { type: 'body_type'; data: BodyTypeResult }
  | { type: 'skincare'; data: SkincareResult };

export interface AnalysisInput {
  type: AnalysisType;
  photoUri: string;
  role: GenderRole;
}

const SYSTEM_PROMPTS: Record<AnalysisType, string> = {
  armocromia: `You are an expert color analyst for Madame & Monsieur app.
Analyze the person's photo and determine their color season, palette, and recommendations.
Return ONLY valid JSON matching this schema exactly:
{
  "season": "spring"|"summer"|"autumn"|"winter",
  "subSeason": string (e.g. "soft summer", "true spring"),
  "paletteTop": string[] (exactly 8 hex color codes, e.g. "#F5E6D3"),
  "paletteAvoid": string[] (exactly 6 hex color codes),
  "byArea": {
    "makeup": string (specific makeup color recommendation, actionable, max 20 words),
    "hair": string (specific hair color recommendation, max 20 words),
    "outfit": string (specific outfit color recommendation, max 20 words),
    "eyewear": string (specific eyewear color/frame recommendation, max 20 words)
  }
}`,

  glow_up: `You are an expert beauty consultant for Madame & Monsieur app.
Analyze the person's photo and provide personalized glow up recommendations.
Return ONLY valid JSON matching this schema exactly:
{
  "makeupDaily": string (daily makeup look recommendation, max 25 words),
  "makeupEvening": string (evening makeup look recommendation, max 25 words),
  "makeupProfessional": string (professional makeup look recommendation, max 25 words),
  "hairCuts": string[] (exactly 3 recommended haircut styles),
  "hairColors": string[] (exactly 3 recommended hair colors),
  "outfitSilhouette": string (recommended outfit silhouette, max 20 words),
  "grooming": string|null (grooming tips if masculine features detected, otherwise null)
}`,

  body_type: `You are an expert fashion consultant for Madame & Monsieur app.
Analyze the person's full body photo and determine their body type with outfit recommendations.
Return ONLY valid JSON matching this schema exactly:
{
  "shape": "rectangle"|"pear"|"hourglass"|"inverted_triangle"|"apple"|"athletic",
  "recommendedOutfits": string[] (exactly 4 outfit style recommendations),
  "avoidOutfits": string[] (exactly 3 outfit styles to avoid)
}`,

  skincare: `You are an expert skincare consultant for Madame & Monsieur app.
Analyze the person's skin in the photo and provide a personalized skincare routine.
Return ONLY valid JSON matching this schema exactly:
{
  "skinType": "oily"|"dry"|"combination"|"normal"|"sensitive",
  "routineMorning": string[] (exactly 4-5 morning routine steps),
  "routineEvening": string[] (exactly 4-5 evening routine steps),
  "keyIngredients": string[] (exactly 4 key ingredients for their skin type)
}`,
};

async function photoToInlineData(photoUri: string): Promise<{ mimeType: string; data: string }> {
  if (photoUri.startsWith('data:')) {
    return { mimeType: 'image/jpeg', data: photoUri.slice(photoUri.indexOf(',') + 1) };
  }

  if (Platform.OS === 'web') {
    // No expo-file-system on web: fetch the blob and base64-encode it.
    const res = await fetch(photoUri);
    if (!res.ok) throw new Error(`Failed to read photo (${res.status})`);
    const blob = await res.blob();
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        resolve(result.slice(result.indexOf(',') + 1));
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
    return { mimeType: blob.type || 'image/jpeg', data: base64 };
  }

  // Native: expo-file-system loaded lazily so it's never bundled on web.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const FileSystem = require('expo-file-system/legacy');
  let base64: string;
  if (photoUri.startsWith('http://') || photoUri.startsWith('https://')) {
    const tmpPath = FileSystem.cacheDirectory + `analysis_tmp_${Date.now()}.jpg`;
    await FileSystem.downloadAsync(photoUri, tmpPath);
    base64 = await FileSystem.readAsStringAsync(tmpPath, {
      encoding: FileSystem.EncodingType.Base64,
    });
    await FileSystem.deleteAsync(tmpPath, { idempotent: true });
  } else {
    base64 = await FileSystem.readAsStringAsync(photoUri, {
      encoding: FileSystem.EncodingType.Base64,
    });
  }
  return { mimeType: 'image/jpeg', data: base64 };
}

/**
 * Direct REST call to the Gemini API via the shared helper, which adds an abort
 * timeout + automatic retry on transient server errors (503/429/…) and returns
 * a human-friendly message on failure. We deliberately avoid the
 * `@google/generative-ai` SDK here: on RN/web it can hang indefinitely with no
 * way to abort, which left the analysis screen stuck on its loading overlay.
 */
async function geminiGenerateJSON(
  systemText: string,
  imageData: { mimeType: string; data: string },
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

  const json = await geminiFetch({
    url,
    apiKey: GEMINI_API_KEY,
    label: 'analysis',
    timeoutMs: ANALYSIS_TIMEOUT_MS,
    body: {
      contents: [
        {
          role: 'user',
          parts: [
            { text: systemText },
            { inlineData: { mimeType: imageData.mimeType, data: imageData.data } },
            { text: 'Analyze this photo and return the JSON response.' },
          ],
        },
      ],
      generationConfig: { responseMimeType: 'application/json' },
    },
  });

  const text: string | undefined = json?.candidates?.[0]?.content?.parts
    ?.map((p: { text?: string }) => p?.text ?? '')
    .join('')
    .trim();

  if (!text) {
    throw new Error('The analysis returned an empty response. Please try again.');
  }
  return text;
}

export async function analyzeProfile(input: AnalysisInput): Promise<AnalysisResult> {
  const { type, photoUri, role } = input;

  const imageData = await photoToInlineData(photoUri);

  const roleContext = role === 'monsieur'
    ? 'The person appears masculine. Adjust recommendations accordingly.'
    : 'The person appears feminine. Adjust recommendations accordingly.';

  const systemPrompt = SYSTEM_PROMPTS[type];

  const text = await geminiGenerateJSON(systemPrompt + '\n\n' + roleContext, imageData);
  const parsed = JSON.parse(text);

  switch (type) {
    case 'armocromia':
      return { type: 'armocromia', data: parsed as ArmocromiaResult };
    case 'glow_up':
      return { type: 'glow_up', data: parsed as GlowUpResult };
    case 'body_type':
      return { type: 'body_type', data: parsed as BodyTypeResult };
    case 'skincare':
      return { type: 'skincare', data: parsed as SkincareResult };
  }
}

/**
 * Category advice: a constructive, on-topic analysis for a specific category
 * (e.g. "Beard" → which beard would suit you). Unlike the four fixed analyses,
 * this is driven by the same categories as the Home generation flow and, in
 * addition to advice, returns a ready-to-generate image prompt so the user can
 * jump straight to Home and "see it on me".
 */
export interface CategoryAdviceResult {
  /** One-line summary of the recommendation. */
  bestPick: string;
  /** 3–5 constructive bullet points (pros, fit, what suits the person). */
  advice: string[];
  /** Things to avoid for this category, given the person's features. */
  avoid: string[];
  /** A complete, photorealistic edit prompt ready to feed the image model. */
  suggestedPrompt: string;
}

export interface CategoryAdviceInput {
  category: string;
  subcategory?: string;
  /** Human-readable focus, e.g. "beard, stubble or facial-hair style". */
  focus: string;
  photoUri: string;
  role: GenderRole;
}

export async function analyzeCategoryAdvice(
  input: CategoryAdviceInput,
): Promise<CategoryAdviceResult> {
  const { category, subcategory, focus, photoUri, role } = input;

  const imageData = await photoToInlineData(photoUri);

  const roleContext = role === 'monsieur'
    ? 'The person appears masculine. Tailor recommendations to a refined masculine aesthetic.'
    : 'The person appears feminine. Tailor recommendations to an elegant feminine aesthetic.';

  const systemPrompt = `You are an expert beauty and style consultant for the Madame & Monsieur app.
Analyze the person's photo and give constructive, personalized advice focused on: ${focus}${
    subcategory ? ` (subcategory: ${subcategory})` : ''
  }, within the "${category}" area.
Consider their actual features (face shape, hair, skin tone, proportions) to justify each suggestion.
Return ONLY valid JSON matching this schema exactly:
{
  "bestPick": string (the single best recommendation, max 12 words),
  "advice": string[] (exactly 4 constructive points explaining WHY it suits them, each max 22 words),
  "avoid": string[] (exactly 2 things to avoid for this person, each max 14 words),
  "suggestedPrompt": string (a complete photorealistic image-edit instruction implementing the bestPick on this exact person; preserve identity, face and body; 2-3 sentences; editorial quality)
}`;

  const text = await geminiGenerateJSON(systemPrompt + '\n\n' + roleContext, imageData);
  return JSON.parse(text) as CategoryAdviceResult;
}
