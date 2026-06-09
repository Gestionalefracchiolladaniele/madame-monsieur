# FASE 5 — Implementation Plan

Roadmap completa per portare Madame & Monsieur dal prototipo UI (Fase 2/3/4) all'app funzionante.
Tutto il file UI è già pronto; manca la logica API + l'integrazione.

---

## 0. Prerequisiti

### 0.1 Pacchetti npm da installare

```bash
pnpm add expo-image-picker expo-file-system expo-sharing expo-media-library
pnpm add react-native-view-shot
pnpm add ffmpeg-kit-react-native
```

Note:
- `expo-image-picker` → foto avatar + foto generazione + foto reference
- `expo-file-system` → leggere file locale come base64/blob per upload
- `expo-sharing` → menu "condividi" sistema
- `expo-media-library` → salvare risultato in galleria
- `react-native-view-shot` → cattura frame della view animata (slider before/after)
- `ffmpeg-kit-react-native` → encoding video mp4 9:16

⚠ `ffmpeg-kit-react-native` è native — richiede `expo prebuild` + rebuild dell'app dev client.
Aggiungere anche al `app.json` plugin section se richiesto.

### 0.2 Variabili `.env` (radice progetto)

```
EXPO_PUBLIC_SUPABASE_URL=...
EXPO_PUBLIC_SUPABASE_ANON_KEY=...
EXPO_PUBLIC_NANOBANA_API_KEY=...
EXPO_PUBLIC_NANOBANA_ENDPOINT=https://api.nanobana.ai/v1/generate
EXPO_PUBLIC_GEMINI_API_KEY=...
```

### 0.3 Loose ends ancora aperti dall'onboarding

- **Avatar upload**: in `AvatarStep`/`onboarding.tsx` la foto viene presa con `expo-image-picker` ma non è ancora uploadata su Supabase Storage. Vedi §1.4.

---

## 1. Generation Module — `src/features/generation/`

### 1.1 `nanobana.ts` — API client

```ts
// Input: foto principale + max 5 ref + prompt ottimizzato
// Output: URL immagine generata 1K (or più per VIP)
// Sostituire endpoint reale + payload corretto secondo doc Nanobana

interface NanobanaInput {
  mainImageUri: string;       // path locale o URL pubblico
  referenceImageUris?: string[]; // max 5
  prompt: string;
  outputSize?: '512' | '1024' | '2048' | '4096';
}

interface NanobanaOutput {
  imageUrl: string;
  durationMs: number;
}

export async function generateNanobana(input: NanobanaInput): Promise<NanobanaOutput>;
```

Implementazione:
1. Converti URI locali → base64 con `expo-file-system.readAsStringAsync(uri, { encoding: Base64 })` (o multipart)
2. POST a `EXPO_PUBLIC_NANOBANA_ENDPOINT` con `Authorization: Bearer ${EXPO_PUBLIC_NANOBANA_API_KEY}`
3. Body: `{ main_image, reference_images[], prompt, output_size }`
4. Restituisce URL.
5. Errori: timeout 60s, retry 1 volta su 5xx, throw con messaggio user-friendly.

### 1.2 `gemini.ts` — Prompt optimizer

```ts
// Sempre usato, anche per preset. Migliora la descrizione utente
// usando il profilo (gender_role + analisi se presente).

interface OptimizePromptInput {
  userPrompt: string;        // preset o custom text
  category: string;          // es. 'hair'
  role: GenderRole;
  profileContext?: {
    season?: string;         // da analisi armocromia
    bodyType?: string;
    glowUpGoals?: string[];
  };
}

export async function optimizePrompt(input: OptimizePromptInput): Promise<string>;
```

Implementazione:
1. SDK `@google/generative-ai` (già in deps)
2. Model: `gemini-2.5-flash`
3. System prompt: "Sei un esperto di consulenza beauty per Madame & Monsieur. Trasforma la richiesta utente in un prompt preciso per AI image generation, includendo dettagli su illuminazione, angolazione, qualità foto realistica, coerenza viso. Output: solo il prompt finale, in inglese, max 200 parole."
4. User message: dati input concatenati.

### 1.3 `generation-store.ts` — Zustand store

```ts
interface GenerationState {
  // Stato corrente in Home
  mainPhoto: string | null;             // URI locale o URL Storage
  referencePhotos: string[];            // max 5
  prompt: string;
  activeCategory: string | null;        // 'hair' | 'makeup' | ...
  activeSubcategory: string | null;
  activePreset: string | null;

  // Result
  isGenerating: boolean;
  lastResult: { id: string; imageUrl: string; matchScore: number } | null;
  error: string | null;

  // Actions
  setMainPhoto: (uri: string | null) => void;
  addReferencePhoto: (uri: string) => void;
  removeReferencePhoto: (i: number) => void;
  setPrompt: (p: string) => void;
  setCategory: (c: string, sub?: string) => void;
  setPreset: (p: string) => void;
  setDeeplinkPrompt: (category: string, prompt: string) => void;  // da Analisi
  generate: () => Promise<void>;
  reset: () => void;
}
```

Atomic selectors come da pattern: `useGenerationStore((s) => s.mainPhoto)`.

`generate()` flow:
1. Validate: `mainPhoto && prompt && activeCategory`
2. Check `users.generations_remaining > 0` (chiamare RPC `consume_generation` ma SOLO dopo successo)
3. Upload `mainPhoto` se locale → `user-photos/{uid}/{nanoid}.jpg`
4. Upload `referencePhotos` → `reference-photos/{uid}/{nanoid}.jpg`
5. Call `optimizePrompt(...)` → optimized prompt
6. Call `generateNanobana({ mainImageUri, referenceImageUris, prompt: optimized })`
7. Download risultato → upload a `generations/{uid}/{nanoid}.jpg`
8. Insert riga in `public.generations`
9. RPC `consume_generation(uid)`
10. Set `lastResult`. Mostra Before/After.

### 1.4 Wire in `src/app/(tabs)/home.tsx`

Modifiche:
- Le categorie attualmente sono `['Hair & Face', 'Makeup & Skin', 'Style & Outfit', 'Body Art']` (label in `MACRO_CATEGORIES`). Espandere a struttura 2-livelli (macro → sub) usando `CATEGORIES` da `types/index.ts` ma con label inglese:
  ```
  Hair & Face: Hair · Brows · Beard
  Makeup & Skin: Makeup · Eyes · Freckles/Blush
  Style & Outfit: Clothing · Eyewear · Accessories
  Body Art: Tattoos · Piercings · Nails
  ```
- Aggiungere subcategory picker (chip row sotto le macro)
- Photo area in alto: `ImagePlaceholder` → diventa `Pressable` che chiama `ImagePicker.launchImageLibraryAsync`. Se `mainPhoto` set, mostra `<Image source={{ uri: mainPhoto }}>`
- Aggiungere row orizzontale "Reference photos" con 5 slot piccoli ciascuno tap → picker
- `GENERATE ✦` button: `onPress={() => useGenerationStore.getState().generate()}`. Disable se !mainPhoto || !prompt
- Loading state: overlay con spinner + "Optimizing... Generating..."
- Risultato → modale Before/After (componente nuovo `<BeforeAfterSlider before={mainPhoto} after={lastResult.imageUrl} />`)
- Deeplink params: leggere `useLocalSearchParams<{ category?: string; prompt?: string }>()` e popolare store all'apertura
- Categorie statiche da rimpiazzare con quelle di `types/index.ts` (vedi sopra)

### 1.5 Avatar upload — chiusura onboarding loose end

In `src/app/onboarding.tsx`, `handleFinish`:
1. Se `avatarUri` (passato da `handleAvatarNext` come secondo arg — già supportato dalla signature ma scartato) è settato, upload via `expo-file-system.uploadAsync` o readAsStringAsync + supabase storage.upload a `user-photos/{uid}/avatar.jpg`
2. Aggiungere `avatar_url: publicUrl` al payload upsert

Modifica anche `handleAvatarNext` per accettare e salvare lo URI:
```ts
const [avatarUri, setAvatarUri] = useState<string | null>(null);
const handleAvatarNext = (n: string, uri?: string) => {
  setName(n);
  if (uri) setAvatarUri(uri);
  setStep(2);
};
```

E in `AvatarStep` `onPress` di GoldButton: `onNext(name, avatarUri)` (già fa).

---

## 2. Analysis Module — `src/features/analysis/`

### 2.1 `gemini-analysis.ts` — 4 tipi analisi

```ts
type AnalysisType = 'armocromia' | 'glow_up' | 'body_type' | 'skincare';

interface AnalysisInput {
  type: AnalysisType;
  photoUri: string;      // avatar o foto intera per body_type
  role: GenderRole;
}

interface ArmocromiaResult {
  season: 'spring' | 'summer' | 'autumn' | 'winter';
  subSeason: string;     // es. 'soft summer'
  paletteTop: string[];  // 8 hex
  paletteAvoid: string[]; // 6 hex
  byArea: {
    makeup: string;      // consiglio cliccabile
    hair: string;
    outfit: string;
    eyewear: string;
  };
}

interface GlowUpResult {
  makeupDaily: string;
  makeupEvening: string;
  makeupProfessional: string;
  hairCuts: string[];
  hairColors: string[];
  outfitSilhouette: string;
  grooming?: string;     // solo monsieur
}

interface BodyTypeResult {
  shape: 'rectangle' | 'pear' | 'hourglass' | 'inverted_triangle' | 'apple' | 'athletic';
  recommendedOutfits: string[];
  avoidOutfits: string[];
}

interface SkincareResult {
  skinType: 'oily' | 'dry' | 'combination' | 'normal' | 'sensitive';
  routineMorning: string[]; // step list
  routineEvening: string[];
  keyIngredients: string[];
}

type AnalysisResult =
  | { type: 'armocromia'; data: ArmocromiaResult }
  | { type: 'glow_up'; data: GlowUpResult }
  | { type: 'body_type'; data: BodyTypeResult }
  | { type: 'skincare'; data: SkincareResult };

export async function analyzeProfile(input: AnalysisInput): Promise<AnalysisResult>;
```

Implementazione:
1. SDK `@google/generative-ai`, model `gemini-2.5-flash` con `generationConfig: { responseMimeType: 'application/json', responseSchema }`
2. Prompt specifico per tipo + foto allegata (`inlineData: { mimeType, data: base64 }`)
3. Parse JSON, valida con zod (già in deps).

### 2.2 `analysis-store.ts` — cache Supabase

```ts
interface AnalysisState {
  cache: Partial<Record<AnalysisType, AnalysisResult>>;
  isRunning: AnalysisType | null;
  error: string | null;

  loadAll: () => Promise<void>;             // fetch da public.analyses dove user_id e role correnti
  runAnalysis: (type: AnalysisType, photoUri: string) => Promise<AnalysisResult>;
}
```

`runAnalysis`:
1. Se `cache[type]` esiste → return
2. Altrimenti chiama `analyzeProfile`, upsert in `public.analyses` con `(user_id, role, type)` unique, aggiorna cache
3. RPC `consume_analysis(uid)` + `bump_glow_up_score(uid, +5)`

### 2.3 `deeplink.ts`

```ts
import { router } from 'expo-router';

// Mappa label inglese consiglio → category id
export function gotoHomeWithPrompt(category: string, prompt: string) {
  router.push({ pathname: '/(tabs)/home', params: { category, prompt } });
}
```

### 2.4 Wire in `src/app/(tabs)/analisi.tsx`

- All'mount, `analysisStore.loadAll()`
- Le 4 card hard-coded diventano dinamiche: `done` se `cache[type]` esiste
- Tap card non completata → mostra modale "Run analysis? Costs 1 analysis credit" → conferma → `runAnalysis(type, user.avatar_url)`
- Tap card completata → naviga a `/(tabs)/analisi/[type]` (nuova route con dettaglio + consigli cliccabili → tap consiglio → `gotoHomeWithPrompt(...)`)
- Aggiornare `ScoreRing` con `user.glow_up_score`
- Subtitle "Analysis updated today" → calcolare da `created_at` più recente

### 2.5 Nuova route `src/app/(tabs)/analisi/[type].tsx`

Pagina dettaglio analisi: rende il `AnalysisResult` corrispondente con consigli cliccabili.
- Armocromia: 4 sezioni (makeup/hair/outfit/eyewear) ognuna con consiglio + bottone "TRY THIS LOOK →"
- Glow Up: lista categorie con CTA per ciascuna
- Body Type: outfit consigliati come list
- Skincare: routine mattina/sera + ingredienti

---

## 3. Export Module — `src/features/export/`

### 3.1 `before-after-video.ts`

```ts
interface ExportVideoInput {
  beforeUri: string;
  afterUri: string;
  outputPath: string;     // path destinazione
  durationSec?: number;   // default 4
}

export async function exportBeforeAfterVideo(input: ExportVideoInput): Promise<string>;
```

Implementazione:
1. Crea un `<View>` headless 1080×1920 con `<Image before>` sovrapposta a `<Image after>` mascherata
2. Anima `maskWidth` da 0 a 100% su 4 secondi con Reanimated 4
3. Cattura ~60 frame (15fps) con `react-native-view-shot.captureRef(ref, { format: 'jpg', quality: 0.9, result: 'tmpfile' })` ad ogni step
4. Aggiungi watermark "Madame & Monsieur" come overlay nella view (rendering nativo, già nel JPG)
5. Concat frames in mp4 via `ffmpeg-kit-react-native`:
   ```
   FFmpegKit.execute(`-framerate 15 -i frame_%03d.jpg -c:v libx264 -pix_fmt yuv420p -vf scale=1080:1920 ${outputPath}`)
   ```
6. Restituisci path file mp4 locale
7. Caller può poi `expo-media-library.saveToLibraryAsync(path)` o `expo-sharing.shareAsync(path)`

### 3.2 `image-export.ts`

```ts
interface ExportImageInput {
  generatedUri: string;
  outputPath: string;
}

export async function exportImageWithWatermark(input: ExportImageInput): Promise<string>;
```

1. Crea View con `<Image source={{ uri: generatedUri }}>` + `<Text>Madame & Monsieur</Text>` sovrapposto in basso
2. `captureRef` → tmp jpg path
3. Restituisci.

### 3.3 Wire in `src/app/(tabs)/storico.tsx`

- Rimpiazza items statici con query Supabase: `select * from generations where user_id = uid and role = activeRole order by created_at desc`
- Tap item → naviga a `/(tabs)/storico/[id]` (nuova route)

### 3.4 Nuova route `src/app/(tabs)/storico/[id].tsx`

- Fetch generation dal route param
- Componente `<BeforeAfterSlider before={original_photo} after={generated_photo}>` interattivo (gesto drag con `react-native-gesture-handler`)
- Bottom toolbar:
  - [Esporta Video] → `exportBeforeAfterVideo` + `saveToLibraryAsync` o share
  - [Esporta Immagine] → `exportImageWithWatermark` + save/share
  - [Salva ⭐] → toggle `is_favorite` (campo già in tabella generations)
  - [Condividi] → `expo-sharing`
  - [Rigenera] → naviga a home con stesso prompt
  - [Elimina] → delete row + delete storage objects, torna a storico

---

## 4. Component condivisi nuovi

### 4.1 `src/components/BeforeAfterSlider.tsx`

Slider interattivo con pan gesture. Usato sia in Home (post-generazione) sia in dettaglio Storico.

```tsx
<BeforeAfterSlider
  before={uri1}
  after={uri2}
  height={400}
  initialPosition={0.5}
/>
```

### 4.2 `src/components/PhotoSlot.tsx`

Slot foto cliccabile con `ImagePicker`. Usato per main photo + reference photos.

### 4.3 `src/components/LoadingOverlay.tsx`

Overlay full-screen con spinner gold + messaggio. Usato durante generazione/analisi.

---

## 5. Storage helpers

### 5.1 `src/lib/storage.ts` (nuovo)

```ts
import { supabase } from './supabase';
import * as FileSystem from 'expo-file-system';

export async function uploadToSupabaseStorage(
  bucket: 'user-photos' | 'generations' | 'reference-photos' | 'exports',
  localUri: string,
  pathInBucket: string,
): Promise<string>;  // returns public URL

export async function downloadFromUrl(url: string, destLocalPath: string): Promise<void>;
```

Implementazione upload:
1. Read file: `FileSystem.readAsStringAsync(uri, { encoding: 'base64' })`
2. Convert to `ArrayBuffer` (`decode` from `base64-arraybuffer`)
3. `supabase.storage.from(bucket).upload(pathInBucket, buffer, { contentType: 'image/jpeg' })`
4. `getPublicUrl(pathInBucket)` per buckets pubblici, signed URL per privati

---

## 6. Update `auth-store.ts`

Sostituire `update().maybeSingle()` con `upsert` per evitare ricomparsa del bug "Profilo non trovato":

```ts
updateUser: async (updates) => {
  const { session } = get();
  if (!session) throw new Error('Sessione non trovata');
  const { data, error } = await supabase
    .from('users')
    .upsert({ id: session.user.id, ...updates }, { onConflict: 'id' })
    .select()
    .single();
  if (error) throw error;
  set({ user: data });
},
```

---

## 7. Update `home.tsx` — categorie corrette

Definire un constants file `src/features/generation/categories.ts`:

```ts
export const MACRO_CATEGORIES = [
  {
    id: 'hair_face',
    label: 'Hair & Face',
    sub: [
      { id: 'hair', label: 'Hair' },
      { id: 'brows', label: 'Brows' },
      { id: 'beard', label: 'Beard', onlyRole: 'monsieur' },
    ],
  },
  {
    id: 'makeup_skin',
    label: 'Makeup & Skin',
    sub: [
      { id: 'makeup', label: 'Makeup' },
      { id: 'eyes', label: 'Eyes' },
      { id: 'freckles_blush', label: 'Freckles / Blush' },
    ],
  },
  {
    id: 'style_outfit',
    label: 'Style & Outfit',
    sub: [
      { id: 'clothing', label: 'Clothing' },
      { id: 'eyewear', label: 'Eyewear' },
      { id: 'accessories', label: 'Accessories' },
    ],
  },
  {
    id: 'body_art',
    label: 'Body Art',
    sub: [
      { id: 'tattoos', label: 'Tattoos' },
      { id: 'piercings', label: 'Piercings' },
      { id: 'nails', label: 'Nails' },
    ],
  },
] as const;

export const PRESETS_BY_SUB: Record<string, string[]> = {
  hair: ['Natural', 'Bob Cut', 'Curtain Bangs', 'Bleached', 'Curly'],
  brows: ['Natural', 'Defined', 'Bold', 'Microblade', 'Laminated'],
  beard: ['Clean Shave', 'Stubble', 'Full Beard', 'Goatee', 'Designer'],
  makeup: ['No Makeup', 'Smoky Eye', 'Bold Lip', 'Editorial', 'Glow'],
  // ... per ogni sub
};
```

E aggiornare anche `types/index.ts` (rimpiazzare le categorie italiane).

---

## 8. Ordine di implementazione consigliato

```
STEP 1 — Foundation (utility, niente UI)
  □ src/lib/storage.ts (upload/download Supabase)
  □ pnpm add expo-image-picker expo-file-system base64-arraybuffer
  □ Fix auth-store updateUser → upsert
  □ Avatar upload in onboarding (chiusura loose end)

STEP 2 — Generation API
  □ src/features/generation/categories.ts
  □ src/features/generation/nanobana.ts
  □ src/features/generation/gemini.ts
  □ src/features/generation/generation-store.ts
  □ Aggiornare types/index.ts (categorie inglesi)

STEP 3 — Generation UI (rewrite home.tsx)
  □ Photo picker (main + 5 ref)
  □ Macro → Sub pickers
  □ Preset row dinamica per sub
  □ Deeplink params handling
  □ src/components/BeforeAfterSlider.tsx
  □ src/components/LoadingOverlay.tsx
  □ Modale post-generazione

STEP 4 — Analysis API
  □ src/features/analysis/gemini-analysis.ts
  □ src/features/analysis/analysis-store.ts
  □ src/features/analysis/deeplink.ts

STEP 5 — Analysis UI
  □ Rewrite analisi.tsx (dynamic cards)
  □ Nuova route (tabs)/analisi/[type].tsx
  □ Consigli cliccabili → deeplink

STEP 6 — Storico
  □ Rewrite storico.tsx (query Supabase)
  □ Nuova route (tabs)/storico/[id].tsx
  □ Pan gesture slider

STEP 7 — Export
  □ pnpm add react-native-view-shot ffmpeg-kit-react-native expo-sharing expo-media-library
  □ expo prebuild + rebuild dev client
  □ src/features/export/image-export.ts
  □ src/features/export/before-after-video.ts
  □ Wire export buttons in storico/[id].tsx

STEP 8 — Polish & test
  □ Error states ovunque (network, quota, permissions)
  □ Loading skeletons
  □ Test su device fisico (camera, gallery, file system permissions)
```

---

## 9. ❌ Esplicitamente fuori scope Fase 5 (per CLAUDE.md)

- RevenueCat / subscription / auto-renew (UI mostra solo "FREE" badge)
- Push notifications
- Profilo pubblico / social
- Multi-lingua (UI rimane inglese)
- i18n (la lib è in deps ma non usata)

---

## 10. Note tecniche importanti

- **Gemini SDK in RN**: `@google/generative-ai` funziona in RN ma alcuni helper (file upload via Files API) richiedono Node. Usare inline base64 per immagini.
- **Nanobana endpoint**: documentazione esatta non confermata. Lo stub in `nanobana.ts` va aggiornato quando hai la doc reale.
- **ffmpeg-kit-react-native**: package nativo grosso (~50 MB). Richiede dev client custom (`expo run:android` / `expo run:ios`), non funziona in Expo Go.
- **RLS**: tutte le query Supabase devono passare l'auth header automatico (già configurato in `supabase.ts`). Le policy filtrano per `auth.uid()` quindi le query non hanno bisogno di filtri user-id espliciti per leggere "i miei dati", ma è buona pratica scriverli comunque.
- **Atomic decrement**: usare sempre le RPC `consume_generation` / `consume_analysis` mai update diretti, per evitare race condition.
- **Storage paths**: convenzione `{bucket}/{user_id}/{nanoid}.jpg`. Le RLS storage policy filtrano per il primo segmento di path che deve coincidere con `auth.uid()`.

---

Fine piano.
