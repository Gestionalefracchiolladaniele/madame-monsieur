import { Platform } from 'react-native';

import { geminiFetch } from './gemini-rest';

/**
 * "Nanobana" = Google "Nano Banana 1" image model, exposed via the Gemini API
 * as `gemini-2.5-flash-image`. We deliberately use Nano Banana 1 (NOT the more
 * expensive Nano Banana 2 / "gemini-3-pro-image-preview"), and we always
 * generate at 1K resolution to keep cost predictable (~€0.035/image).
 *
 * We call the REST endpoint directly (not the legacy @google/generative-ai
 * SDK) because that SDK silently remaps the model to a deprecated *preview*
 * variant (`gemini-2.5-flash-preview-image`).
 *
 * The model takes the user's photo (+ optional reference photos) inline and an
 * edit instruction, and returns an edited image inline (base64). We surface it
 * as a data URI so the existing upload/download pipeline keeps working.
 */

// Image generation uses its own key (a billing-enabled project), falling back
// to the shared text key if the dedicated image key isn't set.
const API_KEY =
  process.env.EXPO_PUBLIC_GEMINI_IMAGE_API_KEY || process.env.EXPO_PUBLIC_GEMINI_API_KEY!;
// Nano Banana 1 (stable, cheapest). Do NOT switch to gemini-3-pro-image (NB2).
const IMAGE_MODEL = 'gemini-2.5-flash-image';
// Always 1K — never higher, to cap cost regardless of subscription tier.
const IMAGE_SIZE = '1K' as const;
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${IMAGE_MODEL}:generateContent`;

export interface NanobanaInput {
  mainImageUri: string;
  referenceImageUris?: string[];
  prompt: string;
  outputSize?: '512' | '1024' | '2048' | '4096';
  /** Edit category/subcategory — used to derive which area may change. */
  category?: string;
  subcategory?: string;
  /** True when the user asked for several changes at once (free-form "All"/"Mix"). */
  freeForm?: boolean;
}

/**
 * Maps an edit category to a short hint telling the model which part of the
 * image it may touch — and, just as importantly, what to leave untouched. The
 * app edits hair, makeup, eyewear, clothing, accessories, tattoos, piercings,
 * nails, etc., so the lock can't be face-only: for body-art / outfit edits the
 * model must be free to work on the body/hands while still preserving identity,
 * skin tone, the surrounding body and the scene.
 */
function scopeHintForCategory(category?: string, subcategory?: string): string {
  const key = subcategory ?? category ?? '';
  if (/hair|brows|beard/.test(key)) return 'the hair / facial hair / brows only';
  if (/makeup|eyes|freckle|blush|skin/.test(key)) return 'the makeup / skin finish only, without changing facial features';
  if (/cloth|outfit|style/.test(key)) return 'the clothing / outfit only, keeping the same body and pose';
  if (/eyewear/.test(key)) return 'the eyewear only';
  if (/accessor/.test(key)) return 'the accessories only';
  if (/tattoo/.test(key)) return 'the tattoo(s) on the skin only, keeping the same body, skin tone and surrounding area';
  if (/piercing/.test(key)) return 'the piercing(s) only';
  if (/nail/.test(key)) return 'the fingernails only, keeping the same hands and skin';
  return '';
}

/**
 * Wraps the user's edit instruction with a strict "surgical edit" system prompt:
 * the model must keep the person's identity and the entire scene byte-for-byte
 * identical, changing ONLY the requested element. This is what gives absolute
 * photo loyalty — the model treats it as an in-place edit, not a re-generation.
 *
 * Works for every edit type the app supports (hair, makeup, eyewear, clothing,
 * accessories, tattoos, piercings, nails…): identity + scene are always locked,
 * while the named target area is what may change.
 */
function buildEditInstruction(
  prompt: string,
  editScope?: string,
  freeForm?: boolean,
  hasReferences?: boolean,
): string {
  const target = freeForm
    ? 'ONLY the specific elements the user explicitly requested below'
    : editScope
      ? `ONLY ${editScope}`
      : 'ONLY the specific element the user requested below';

  const rules = [
    `1. EDIT ${target}. Everything else in the image stays byte-for-byte identical.`,
    "2. IDENTITY LOCK — highest priority: it must be unmistakably the SAME person. Keep the exact same face, head shape and size, bone structure, jawline, eyebrows, eye shape/color/spacing, nose, lips, teeth, ears, hairline, skin tone, freckles/moles, wrinkles, expression and apparent age. Do NOT make the face younger, slimmer, more symmetric, more 'model-like' or more attractive. If you cannot keep the face identical, keep the original face unchanged.",
    '3. POSE LOCK: keep the exact same body pose, stance, head tilt, gaze direction, arm/hand positions, shoulder line and camera angle/distance. The silhouette and proportions must match the original precisely — do not re-pose, re-frame or restyle the body.',
    '4. SCENE LOCK: keep the same background, environment, props, lighting direction, color temperature, shadows, perspective and crop/aspect ratio.',
    '5. Do NOT beautify, slim, smooth skin, retouch, or change makeup, hair, clothing, tattoos, piercings or nails that were NOT explicitly requested.',
    '6. For body/clothing edits (tattoos, piercings, nails, clothing, accessories): keep the SAME body, pose, skin tone and surrounding area; fit the new element onto the existing body in its current pose, with correct perspective, drape and lighting — never replace the body or change the pose to show the garment.',
    '7. Match the original photo’s grain, sharpness, depth of field and photographic look so the edit is seamless and photorealistic; the new element must blend into the original lighting.',
  ];
  if (hasReferences) {
    rules.push(
      '8. Images after the first are REFERENCES for the requested change only (style/shape/color/detail). Do NOT copy their faces, bodies, hands, poses, backgrounds or identity — only borrow the look of the requested element.',
    );
  }

  return [
    'You are a precision photo-retouching engine. Treat the FIRST image as a fixed photograph of a real person. Perform a localized IN-PLACE EDIT on top of it — never regenerate the person or the scene from scratch.',
    '',
    'ABSOLUTE RULES — follow every one, in priority order:',
    ...rules,
    '',
    'REQUESTED EDIT:',
    prompt,
    '',
    'Output: the original photo with ONLY the requested change applied. Same person, same pose, same framing, same resolution and aspect ratio. Return only the edited image.',
  ].join('\n');
}

export interface NanobanaOutput {
  imageUrl: string;
  durationMs: number;
}

/** Read any URI (http, data:, blob:, file://) into a raw base64 string. */
async function uriToBase64(uri: string): Promise<string> {
  if (uri.startsWith('data:')) {
    // Already a data URI — strip the header and return the payload.
    return uri.slice(uri.indexOf(',') + 1);
  }

  if (Platform.OS === 'web') {
    // On web there's no expo-file-system: fetch the blob and base64-encode it.
    const res = await fetch(uri);
    if (!res.ok) throw new Error(`Failed to read image (${res.status})`);
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string; // "data:<mime>;base64,XXXX"
        resolve(result.slice(result.indexOf(',') + 1));
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }

  // Native: use expo-file-system (loaded lazily so it's never bundled on web).
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const FileSystem = require('expo-file-system/legacy');
  if (uri.startsWith('http://') || uri.startsWith('https://')) {
    const tmpPath = FileSystem.cacheDirectory + `tmp_${Date.now()}.jpg`;
    await FileSystem.downloadAsync(uri, tmpPath);
    const b64 = await FileSystem.readAsStringAsync(tmpPath, {
      encoding: FileSystem.EncodingType.Base64,
    });
    await FileSystem.deleteAsync(tmpPath, { idempotent: true });
    return b64;
  }
  return FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
}

export async function generateNanobana(input: NanobanaInput): Promise<NanobanaOutput> {
  const { mainImageUri, referenceImageUris = [], prompt, category, subcategory, freeForm } = input;

  const startMs = Date.now();

  const mainBase64 = await uriToBase64(mainImageUri);
  const refBase64s = await Promise.all(
    referenceImageUris.slice(0, 5).map((uri) => uriToBase64(uri)),
  );

  // Build the strict identity-lock instruction so the model edits ONLY the
  // requested element and keeps the person + scene 100% faithful.
  const editScope = scopeHintForCategory(category, subcategory);
  const instruction = buildEditInstruction(prompt, editScope, freeForm, refBase64s.length > 0);

  // Multimodal request: instruction + the main photo (subject to edit) + any
  // reference photos for style/detail guidance.
  const parts: any[] = [
    { text: instruction },
    { inline_data: { mime_type: 'image/jpeg', data: mainBase64 } },
    ...refBase64s.map((b64) => ({ inline_data: { mime_type: 'image/jpeg', data: b64 } })),
  ];

  // Shared helper: abort timeout + automatic retry on transient 503/429/… and a
  // human-friendly error message instead of raw JSON. Image generation can take
  // a while, so we allow a longer timeout.
  const data = await geminiFetch({
    url: ENDPOINT,
    apiKey: API_KEY,
    label: 'generation',
    timeoutMs: 90_000,
    body: {
      contents: [{ parts }],
      // Force 1K output regardless of the caller's outputSize, so we never
      // generate (and pay for) 2K/4K images. Low temperature keeps the model
      // close to the source image (less creative drift = more loyalty).
      generationConfig: {
        responseModalities: ['IMAGE'],
        imageConfig: { imageSize: IMAGE_SIZE },
        temperature: 0.25,
      },
    },
  });
  const responseParts = data?.candidates?.[0]?.content?.parts ?? [];
  const imagePart = responseParts.find((p: any) => p.inlineData?.data || p.inline_data?.data);
  const inline = imagePart?.inlineData ?? imagePart?.inline_data;

  if (!inline?.data) {
    // Surface any text the model returned (e.g. a refusal) for debugging.
    const textPart = responseParts.find((p: any) => p.text)?.text ?? '';
    throw new Error(`Image generation returned no image. ${textPart ? `Model said: ${textPart}` : ''}`.trim());
  }

  const mime = inline.mimeType ?? inline.mime_type ?? 'image/png';
  const imageUrl = `data:${mime};base64,${inline.data}`;

  return { imageUrl, durationMs: Date.now() - startMs };
}
