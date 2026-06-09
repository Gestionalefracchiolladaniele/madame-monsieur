# CLAUDE.md — Madame & Monsieur · AI Virtual Try-On

App mobile AI virtual try-on + consulenza bellezza. **Target** B2C int · **UI** EN.
**Stack:** Expo 54 · RN 0.81.5 · TS strict · Expo Router 6 · Supabase + **Google Sign-In nativo** (`@react-native-google-signin` su iOS/Android → `signInWithIdToken`; fallback OAuth web) · Zustand · **MMKV 4** (NitroModules, peer `react-native-nitro-modules` ≥0.33) · **Nano Banana 1 (`gemini-2.5-flash-image`) 1K REST** (generazione) + **Gemini 2.5 Flash-Lite REST** (analisi+optimize) · Reanimated 4 · view-shot · expo-sharing · expo-media-library · expo-image-manipulator · ffmpeg-kit · expo-clipboard.
**Status:** FASE 2..8.5 ✅ — onboarding 6 step · referral 6-digit + paywall censured · generazione Gemini Image REST (chiave dedicata + billing, 1K forzato, identity-lock, JPEG compressione, watermark M&M tricolore) · campo libero Home (macro All + sub Mix) · analisi per categoria + Style Advice · overlay caricamento premium condiviso · tutte le chiamate Gemini via REST robusto (timeout+retry, NO SDK) · role-switch robusto · web-safe IO · **rebrand completo Cartomanzia→Madame & Monsieur · login Google nativo · brand asset M&M (icona/splash/barra) · typecheck pulito**. **Next:** primo EAS build preview → SHA-1 → OAuth Client ID Android (login nativo su device) · Play Store build.

---

## Tabs
- **Home:** foto main (sempre cambiabile: tap foto o chip "↺ Change photo") + 5 ref → macro→sub→preset(5)+campo libero+[GENERA] → BeforeAfterSlider modal result (watermark M&M, no Match Score). Macro **All** (free-form combina tutto) + ogni macro ha sub **Mix** (free-form per quella categoria). All/Mix hanno preset combinati. `inputReady`=sub scelta OR macro free-form. `freeForm`=All OR sub `_mix`. Preset highlight via `activePreset`; `setPreset` mette prompt completo in TextInput. Durante generazione: AnalysisLoadingOverlay + tab bar nascosta.
- **Analisi:** 4 card (armocromia·glow_up·body_type·skincare) → `/analysis-photo/[type]` → ANALYZE → `analisi/[type]` (UnlockModal se locked). **+ "Style Advice":** card per sub-categoria → `/category-advice/[sub]` → consigli + **"✦ See it on me"** → `gotoHomeWithPrompt`.
- **Storico:** filter All/Generations/Analyses/**Favorites** · masonry merged sort DESC · `useFocusEffect` (refresh al focus) · gen tap → `storico/[id]` (slider+watermark M&M+Favorite+Regenerate(foto+prompt)+delete+export img/video 9:16 watermark, no Match Score) · analisi tap → `analisi/[type]?from=history` (back torna a Storico).
- **Impostazioni:** Sub tier+SubModal · Referral item `2/8` badge+tap copia · Active Mode toggle (`isSwitching`) · /profile · logout.

## Categorie & Analisi
| Macro | Sub |
|---|---|
| `hair_face` | Hair · Brows · Beard (M only) · Mix |
| `makeup_skin` | Makeup · Eyes · Freckles/Blush · Mix |
| `style_outfit` | Clothing · Eyewear · Accessories · Mix |
| `body_art` | Tattoos · Piercings · Nails · Mix |

Macro free-form extra: `all` ("All", no sub). **Analisi types:** `armocromia` (selfie · season+palette+area) · `glow_up` (selfie · makeup/hair/silhouette/grooming) · `body_type` (foto intera · shape+outfit) · `skincare` (selfie · type+routine+ingredienti). Consigli cliccabili → `gotoHomeWithPrompt(category,prompt,photoUri)`.

**Preset (`categories.ts`):** `PRESETS_BY_SUB: Record<string,{label,prompt}[]>` ~60 preset, prompt 2-3 frasi ottimizzate Nanobana (preserve face/body, editorial). `generate()` salta `optimizePrompt` se `activePreset`. Helper: `isFreeFormMacro`/`isMacroMixSub`/`getCategoryFocus`/`getInputPlaceholder`/`getVisibleSubs`.

---

## Onboarding Flow
```
Login Google → _layout listener (single source) → check role_completed
  false → /onboarding (6 step 0..5, badge "0X/05" escluso Role)
    0 Role MADAME|MONSIEUR (no back) · 1 Avatar (selfie+nome+DOB, upload bloccante user-photos/{uid}/{role}/avatar.jpg)
    2 Referral (big avatar + 6-digit, skip ok → apply_referral RPC) · 3 Interests chip multi · 4 Style 2×2+full · 5 Goal radio + [START YOUR GLOW UP ✦]
    → setOnboardingInProgress(true) → UPSERT users + user_role_profiles → apply_referral (best-effort)
    → refreshUser → SubModal mandatory → onClose: setOnboardingInProgress(false)+redirect
    → skincare|'personal style'|'find my' → /analisi · single interest → /home?category · default → /home
  true → /(tabs)/home

Back arrow: SVG chevron gold 11×11 top:70 left:12 hitSlop16 · visible step>0 · StepBadge paddingLeft:24
Role switch (Settings): se profilo target role_completed!=true → Alert "Set up" → /onboarding?fromRoleSwitch=1 (skip step 0+referral+SubModal, step /04, → impostazioni) · isSwitching guard · refreshUser PRIMA di flip.
```

## Flussi
- **Generazione:** picker → upload → (Gemini optimize se non preset) → Nanobana (identity+pose lock, max 5 ref) → compressToJpeg → upload generations bucket → INSERT generations → mostra result + `consume_generation` fire-and-forget → **redirect a `/(tabs)/storico/[id]?from=home`** (no modal). Durante: AnalysisLoadingOverlay + tab bar nascosta. Watchdog 130s anti-stallo.
- **Analisi:** card → `/analysis-photo/[type]` (fuori tabs) → picker (default avatar, aspect 1:1 o 3:4 per body_type · web→library) → ANALYZE → `runAnalysis` → `/analisi/[type]`.
- **Switch ruolo:** un account, 2 profili indipendenti · subscription+referral account-level (pool unico) · gen/analyses filtrate per active_role · `bump_glow_up_score` ruolo attivo.
- **Subscription:** SubModal 4 piani · `refill_subscription(p_user_id,p_tier)` · RevenueCat = STEP 8+.
- **Referral:** ogni user `referral_code` 6-digit unique (trigger `handle_new_user`→`generate_referral_code()`). Onboarding step 2 input → `apply_referral`: referrer +1 referral_total+referral_available, referred +1 gen, UNIQUE referred_user_id (one-shot). UX: 1 invito=+1 gen, 3 inviti=+1 analisi.
- **Paywall:** out-of-credits → `runAnalysis` esegue MA marca `lockedTypes[type]=true`, NON consuma · `analisi/[type]` banner "🔒 Result locked" + content blurred (opacity 0.35, pointerEvents none) + UnlockModal (Upgrade · Invite 3 friends · Maybe later).

## Sottoscrizione
| Tier | € | /Mese | Limite |
|---|---|---|---|
| Free | 0 | 3 gen | 1/sett, 512px, no analisi |
| Starter | 4.99 | 20 gen + 1 analisi | 1K, salva |
| Pro | 9.99 | 100 gen + ∞ analisi | 2K, priority |
| VIP | 19.99 | ∞ gen + ∞ analisi | 4K, no watermark |

**API:** Nanobana €0.03/gen · Gemini <€0.001/call. **Break-even:** 1k×30% Starter = €1.500 rev, €150 API, margine €1.350.

---

## File Structure
```
src/app/
  _layout.tsx              Stack (index·onboarding·profile·analysis-photo/[type]·category-advice/[sub]·(tabs)) · auth listener single source · onboardingInProgress guard · ignora TOKEN_REFRESHED/USER_UPDATED · setUser legge referral_* da v_active_profile
  index.tsx                Google login · G-button SVG gradient+halo+shimmerOnly · ❌ NO local onAuthStateChange
  onboarding.tsx           6 step · goalOverride param · setOnboardingInProgress(true/false) · apply_referral best-effort · SubModal mandatory · back arrow gold chevron
  analysis-photo/[type]    FUORI tabs · picker analisi · web→library · aspect 1:1 o 3:4 · role da user.active_role · AnalysisLoadingOverlay
  category-advice/[sub]    FUORI tabs · picker→analyzeCategoryAdvice→consigli+"See it on me"→gotoHomeWithPrompt(category,prompt,photoUri) · role da store · AnalysisLoadingOverlay
  profile.tsx              Edit name+avatar+DOB · updateUser smista · avatar cache-bust ?v=Date.now()
  (tabs)/
    home.tsx               photo (tap = cambia foto, pickMainPhoto) +5ref+macro(+All)→sub(+Mix)→preset+campo libero+GENERATE · inputReady/freeForm · activePreset highlight · deeplink prefill via store (gotoHomeWithPrompt) + fallback param · fine gen → router.push storico/[id]?from=home (clearLastResult, no modal)
    analisi.tsx            4 card + "Style Advice" card per sub → /category-advice/[sub]
    analisi/[type].tsx     dettaglio 4 tipi · mostra foto analizzata (analyzedPhotos) · isLocked banner+blurred+UnlockModal · TryButton/inline → gotoHomeWithPrompt(...,photoUri) · param from=history → goBack torna a Storico
    storico.tsx            filter All/Generations/Analyses/Favorites · Promise.all merge sort · useFocusEffect refresh
    storico/[id].tsx       BeforeAfter+watermark M&M · Favorite/Regenerate(foto+prompt)/delete · no Match Score · captureViewWithWatermark + exportBeforeAfterVideo · param from (home|history) → goBack coerente
    impostazioni.tsx       Sub · Referral item badge 2/8+tap copia · Active Mode toggle isSwitching · /profile

src/features/
  role-provider/           useRole (SOLO dentro tabs) · setRole: profilo incompleto NON scrive DB, passa role param a onboarding · web-safe confirm/notify
  onboarding/steps/        Role·Avatar·ReferralStep·Interests·Style·Goal · stepNumber/stepTotal props opzionali (role-switch /04)
  generation/              categories.ts (macro All + sub Mix + preset + helper) · gemini.ts optimize (REST geminiFetch `gemini-2.5-flash-lite`, NO SDK, fallback raw prompt · in-place EDIT instruction: descrive SOLO la modifica, NO viso/identità/POSE/sfondo/luci · focusHint/freeForm) · gemini-rest.ts (geminiFetch: timeout+retry 503/429/500/502/504 + humanizeGeminiError) · nanobana.ts (REST Gemini Image NB1, 1K forzato, temp 0.25, IO cross-platform, geminiFetch 90s · **identity+pose lock**: buildEditInstruction (IDENTITY LOCK + POSE LOCK + SCENE LOCK, no beautify/re-pose) + scopeHintForCategory → edita SOLO area categoria (hair/tattoo/nails/clothing…); freeForm=solo elementi richiesti) · generation-store (passa category/subcategory/freeForm a nanobana · compressToJpeg result · result fire-and-forget + watchdog 130s · clearLastResult · setDeeplinkPrompt prefill)
  analysis/                gemini-analysis.ts (REST via geminiFetch, modello `gemini-2.5-flash-lite`, NO SDK · analyzeProfile + analyzeCategoryAdvice) · analysis-store (cache·analyzedPhotos·lockedTypes·paywallForType) · deeplink (gotoHomeWithPrompt setta store direttamente + foto)
  export/                  image-export.{ts,web.ts} · before-after-video.{ts,web.ts} (FFmpegKit dynamic, mp4 9:16)

src/components/
  SubscriptionModal · UnlockModal (expo-clipboard) · LoadingOverlay (legacy, generic)
  AnalysisLoadingOverlay   condiviso analisi+generazione (props title/phases/phaseMs/lastCreepMs) · foto in doppio anello (esterno gradiente rotante + interno gold controrot.) + 3 particelle gold orbitanti + scan line gradiente + halo radiale + progress bar reale legata alle fasi + % · layout-anim (entering/exiting/key) SOLO native (fix removeChild crash su web)
  ui/MNM.tsx               RoleGlowOverlay (SHIMMER_SV makeMutable) · RoleGlowButton · StepBadge · AvatarSlot · GoldButton · ScoreRing · MnMWatermark (M&M Georgia italic, & gold, centrato in basso)
  ui/MNMTabBar.tsx         floating pill · tab attiva SVG gradient + pulse + FadeIn · nascosta se isGenerating (legge store)
  PhotoSlot · BeforeAfterSlider (linea sottile + glow gold + M&M centrato, no bordo)

src/lib/
  auth-store.ts            User=v_active_profile + referral_* · onboardingInProgress · updateUser smista ACCOUNT_FIELDS vs PROFILE_FIELDS
  storage.ts               web fetch+blob · native expo-file-system/legacy · getPublicUrl (bucket public)
  image-compress.{ts,web.ts}  compressToJpeg(uri,quality=0.85) → data:jpeg · native expo-image-manipulator · web canvas · fallback all'originale on error
  dialog.ts                notify/confirm/choose cross-platform · supabase.ts · tokens.ts

src/types/index.ts          User+referral_* · ReferralLog · CATEGORIES · Generation.is_favorite
supabase-full-reset.sql     UNICO file SQL — DROP all + ricreazione totale
metro.config.js             platforms ['web','ios','android','native'] · assetExts mp4
```

---

## Database (`supabase-full-reset.sql`)
**Tables:**
- `users` (account): id, email, active_role, role_completed, subscription_tier, subscription_renewal_date, revenuecat_id, generations_remaining, analyses_remaining, **referral_code UNIQUE 6-digit**, referral_total, referral_available, language, notifications_enabled, timestamps
- `user_role_profiles` PK(user_id,role): name, avatar_url, date_of_birth, onboarding_interests[], onboarding_style, onboarding_goal, glow_up_score, role_completed
- `generations`: id, user_id, role, category, subcategory, original_photo, reference_photos[], prompt, generated_photo, profile_match_score, is_favorite, created_at
- `analyses`: id, user_id, role, type CHECK `armocromia|glow_up|body_type|skincare`, result JSONB, UNIQUE(user_id,role,type)
- `subscription_logs` · `referral_logs` (referrer_user_id, referred_user_id, code, UNIQUE referred_user_id one-shot)

**View `v_active_profile`:** join users + user_role_profiles[active_role] + referral_*. App legge solo da qui. LEFT JOIN: profilo mancante → NULL → app naviga a /onboarding.

**Functions:** `consume_generation(p_user_id)` · `consume_analysis(p_user_id)` · `bump_glow_up_score(p_user_id,p_delta)` (ruolo attivo) · `refill_subscription(p_user_id,p_tier)` · `apply_referral(p_user_id,p_code)` · `generate_referral_code()` (random 6-digit unique, retry 50) · `handle_new_user` (AFTER INSERT auth.users → public.users + referral_code).

**Storage buckets** (tutti `public:TRUE`): `user-photos` `{uid}/{role}/avatar.jpg` · `generations` `{uid}/{nanoid}.jpg` · `reference-photos` · `exports` `{uid}/{nanoid}.{mp4|jpg}`.

**RLS:** Tables `auth.uid()=user_id` su tutte (referral_logs legge dove uid=referrer OR referred). Storage: **SELECT pubblica** (URL uuid+nanoid imprevedibile, pattern Slack/Discord) · INSERT/UPDATE/DELETE solo se `auth.uid()::text = (storage.foldername(name))[1]`.

**Scritture (`updateUser` smista):** ACCOUNT_FIELDS (email,active_role,subscription_tier,generations_remaining,analyses_remaining,referral_*) → `users` UPDATE · PROFILE_FIELDS (name,avatar_url,date_of_birth,onboarding_*,glow_up_score,role_completed) → `user_role_profiles` UPSERT WHERE role=active_role.

**Runbook:** esegui `supabase-full-reset.sql` UNA VOLTA · logout/login per ri-idratare · `pnpm start --clear`. **RPC convention:** params `p_*`.

---

## State Management
- **useAuthStore:** `session·user(v_active_profile+referral_*)·isLoading·onboardingInProgress` · `hydrateAuth·refreshUser·updateUser(smista)·signOut·setOnboardingInProgress` (blocca redirect listener durante SubModal mandatory).
- **useGenerationStore:** input(mainPhoto·refs·prompt·activeCategory·activeSubcategory·activePreset·presetPrompt) · output(isGenerating·lastResult·error) · `setDeeplinkPrompt(cat,prompt,photoUri?)` prefill (macro `all`+prompt+mainPhoto) · `generate()` (compress+upload+insert, result immediato, consume_generation fire-and-forget, watchdog 130s) · `clearLastResult()`.
- **useAnalysisStore:** cache-first · `cache·lastUpdated·analyzedPhotos·lockedTypes·isRunning·paywallForType·error` · `runAnalysis`: salva foto in analyzedPhotos · se out-of-credits esegue MA marca locked e NON consuma · `isTypeLocked·unlockType·showPaywall·hidePaywall`.
- **useRole** (Context, deriva da user.active_role): `role·setRole(async, ignore se isSwitching, check role_completed→Alert+fromRoleSwitch=1, refreshUser PRIMA di flip)·isSwitching·accent·rgb·gradient·isMadame·isMonsieur`.
- **Side-effect bridge:** dopo ogni RPC che modifica users/user_role_profiles → `refreshUser()`.

## Routing Map
| Path | Note |
|---|---|
| `/` | Google login (no listener locale) |
| `/onboarding` | `?fromRoleSwitch=1&role=X` skip step 0+referral+SubModal · step /04 · role da param (DB non toccato) |
| `/profile` | Edit profile (fuori tabs) · avatar cache-bust |
| `/analysis-photo/[type]` | Photo picker analisi (fuori tabs, gestureEnabled:false) · role da store |
| `/category-advice/[sub]` | Consigli per categoria (fuori tabs) · `?category&sub&label` · "See it on me" → home |
| `/(tabs)/home` | deeplink via store prefill (gotoHomeWithPrompt) · `?category&prompt` fallback legacy · fine gen → push storico/[id]?from=home |
| `/(tabs)/analisi` | 4 card + Style Advice · `/(tabs)/analisi/[type]?from=history` dettaglio + foto + UnlockModal (goBack coerente) |
| `/(tabs)/storico` | Filter All/Gen/Analyses/Favorites + merged · `/(tabs)/storico/[id]?from=home\|history` dettaglio gen (goBack coerente) |
| `/(tabs)/impostazioni` | Settings + Referral item + role toggle (web-safe confirm) |

Auth listener ignora `TOKEN_REFRESHED/USER_UPDATED`, rispetta `onboardingInProgress`. **RoleProvider montato SOLO in `(tabs)/_layout` → schermate fuori tabs leggono role da `user.active_role`.**

---

## Env & Setup
`.env` (EXPO_PUBLIC_*): `SUPABASE_URL` · `SUPABASE_ANON_KEY` · `GEMINI_API_KEY` (analisi+optimize, free tier) · **`GEMINI_IMAGE_API_KEY`** (SOLO generazione foto, progetto con **billing attivo** — image free tier=0 da dic 2025; fallback a GEMINI_API_KEY se vuota) · `GOOGLE_WEB/SECRET/ANDROID_CLIENT_ID`.

**Billing immagini:** NB1 (`gemini-2.5-flash-image`) richiede billing. Su AI Studio (`aistudio.google.com/apikey`) crea chiave su progetto con fatturazione + limite spesa mensile (es. 1€, blocca con ~10min latenza). NO service account (chiave `AIza` basta). Abilitare "Generative Language API".

**Setup:** 1) `pnpm install` · 2) `.env` · 3) Supabase `supabase-full-reset.sql` · 4) Google OAuth provider · 5) `pnpm start --clear` · 6) Video export: `pnpm expo prebuild` + native rebuild.

**Identità app (rebrand):** name `Madame & Monsieur` · slug `madame-and-monsieur` · EAS projectId `6cc049d2-8907-437b-9c19-0f7392d71c9b` · owner `praticantisokagakkai` · scheme `madameetmonsieur` · package/bundle `com.madameetmonsieur.app(.preview/.development)`. Valori centralizzati in `env.ts` (NAME/SCHEMES/PACKAGES/BUNDLE_IDS), letti da `app.config.ts`. `app.json` allineato. **MMKV store id `madame-monsieur`** (auth-store su id separato `supabase-auth`). pkg npm `madame-monsieur`.

**Login Google NATIVO:** `index.tsx` su iOS/Android usa `GoogleSignin.configure({webClientId})` + `signIn()` → `supabase.auth.signInWithIdToken`. Web = fallback `signInWithOAuth` (`redirectTo: window.location.origin`). Plugin `@react-native-google-signin/google-signin` in `app.config.ts`. **⚠️ Richiede OAuth Client ID Android (package + SHA-1) creato DOPO il primo EAS build** (la keystore esiste solo post-build): `eas build` → SHA-1 da `eas credentials` → crea Client ID Android in Google Cloud → senza, `signIn()` su device dà `DEVELOPER_ERROR`.

**Brand asset M&M (M rosa + & gold + M blu):** sorgente vettoriale `assets/brand/mnm-icon.svg` (Georgia bold-italic) → rasterizzati via `scripts/gen-icons.mjs` (resvg-js, carica `georgiaz.ttf` esplicito) in `icon.png`/`adaptive-icon.png`/`splash-icon.png`/`splash.png`/`favicon.png`. Stessa tricromia in `BeforeAfterSlider` (knob) e `MnMWatermark`. Colori: Madame `#E84DD8` · gold `#EAC84A` · Monsieur `#22C1F5`.

**EAS env (preview):** `SUPABASE_URL/ANON_KEY` · `GEMINI_API_KEY` · `GEMINI_IMAGE_API_KEY` · `GOOGLE_WEB_CLIENT_ID` già caricate (`eas env:list --environment preview`). **Manca `GOOGLE_ANDROID_CLIENT_ID`** (da aggiungere dopo aver creato il Client ID Android). **⚠️ Chiavi Gemini esposte in chat in una sessione → da ruotare.**

**OTA vs build:** OTA (`eas update --branch preview`) spinge SOLO il JS bundle. Modifiche NATIVE (plugin google-signin, MMKV4/Nitro, scheme/package, icona/splash) viaggiano SOLO con un nuovo `eas build` — un OTA su un binario che non le contiene crasha. Ordine corretto: build (con plugin) → poi OTA per fix JS.

---

## Design System
**Font:** Georgia italic (titoli/logo) + Inter (UI). **BG:** `#0A0818` / `#0D0A1E`. ❌ No star field.
**RoleGlowOverlay** (riusabile): gradient fill SVG + shimmer sincronizzato via `SHIMMER_SV = makeMutable(0)` modulo-level · props `role·borderRadius·intensity·diagonal·shimmerOnly` · `ensureShimmerStarted()` lazy 3200ms. Usato in RoleGlowButton, RoleStep cards, Settings toggle, Auth G-button.
**RoleGlowButton** (CTA primari): h62 br50 + gradient role + shimmer + Georgia 17 ls1.8 + shadow accent.
**Glass card:** `rgba(10,8,24,0.52)` br28 border `rgba(rgb,0.22)`. **GoldButton** (CTA secondari): h60 br50 SVG gradient.
**TabBar:** floating pill border+shadow role · tab attiva SVG gradient alpha 0.30 + bordo accent + icon pulse + label FadeIn · `overflow:hidden` + paddingVertical:6.

**Glow OBBLIGATORIO** (SVG RadialGradient, NO `<View borderRadius>`):
```tsx
<Svg style={StyleSheet.absoluteFillObject}>
  <Defs><RadialGradient id="g" cx="50%" cy="50%" rx="50%" ry="50%">
    <Stop offset="0%" stopColor={`rgba(${rgb},0.65)`} />
    <Stop offset="35%" stopColor={`rgba(${rgb},0.25)`} />
    <Stop offset="75%" stopColor={`rgba(${rgb},0)`} />
  </RadialGradient></Defs>
  <Ellipse cx={0} cy={0} rx={SW*0.70} ry={SH*0.38} fill="url(#g)" />
</Svg>
```
**Stop opacità:** 0.45-0.65 / 0.12-0.25 / 0. **Madame:** `232,77,216`+`169,108,245`. **Monsieur:** `34,193,245`+`61,122,238`. **Auth:** 4 angoli.
**Gradient buttons OBBLIGATORIO:** SVG LinearGradient+Rect absoluteFillObject (NO `backgroundColor`).
**Animazioni:** Press `withSpring(0.92)` · Entrance `FadeInDown.delay(N*80)` · Pulse `withRepeat(withSequence(...))` · Shimmer globale `makeMutable` modulo-level · Tab `Layout.springify().damping(18)` · **AnimatedPressable** a livello modulo (NO inside render).

---

## Fasi
```
FASE 2–4.5 ✅ onboarding, tab layout, schermate, design polish
FASE 5–7   ✅ Generation/Analysis API+UI · Storico · Export (FFmpeg mp4 9:16 + watermark)
STEP 7.5   ✅ Schema per-ruolo (user_role_profiles + v_active_profile + bump role-aware) · auth-store split · DOB · web storage · SubModal mandatory · RoleGlowButton
STEP 7.6   ✅ Visual Polish: RoleGlowOverlay shimmer globale · CTA→RoleGlowButton · Auth G-button gradient · Settings tier dinamico+toggle · SubModal Starter→Pro→VIP→Free · TabBar overflow:hidden
STEP 7.7   ✅ Referral + Paywall + Storico Filter + SQL Reset + Auth Race Fix (onboardingInProgress flag, listener single source)
STEP 8.0   ✅ Generation live (nanobana REST NB1, chiave dedicata billing, 1K forzato) · campo libero (macro All + sub Mix + helper) · analisi per categoria (analyzeCategoryAdvice + category-advice + Style Advice + See it on me) · role-switch fix (no DB write iniziale, step /04, redirect prima di refreshUser) · web-safe (dialog.ts, IO fetch+blob, role da store fuori tabs) · avatar cache-bust
STEP 8.1   ✅ Analisi fix + UX: gemini-analysis su REST diretto + timeout 45s (NO SDK che si appende → niente loader infinito) · AnalysisLoadingOverlay dedicato (foto in ring gradient rotante + scan line + fasi animate) · dettaglio analisi mostra la foto analizzata (analyzedPhotos store) · deeplink generazione PREFILLA tutto (prompt + macro all + mainPhoto = foto analizzata) → utente preme solo GENERA · setDeeplinkPrompt usa macro `all` (era `mix` inesistente → inputReady false)
STEP 8.2   ✅ Generation UX fixes: result mostrato SUBITO dopo insert (consume_generation+refreshUser fire-and-forget, non bloccano overlay → fix "immagine generata ma serve restart") · Match Score RIMOSSO (era casuale, fuorviante; colonna DB resta a 100) · compressToJpeg (expo-image-manipulator native + canvas web, ~0.85 → foto ~10× più piccole su Supabase, qualità invariata) · watermark `MnMWatermark` (M&M Georgia italic, & gold, centrato in basso) overlay in-app su result+storico (export brucia il suo) · Regenerate → gotoHomeWithPrompt con foto+prompt (prefill completo) · bottone "Save"→"Favorite" + filtro Favorites in storico · overlay generazione = stesso AnalysisLoadingOverlay (colori/design identici, solo title/phases/pacing diversi: phaseMs 6s + lastCreepMs 22s = % lenta e veritiera)
STEP 8.3   ✅ Gen loop fix + nav/UX: optimizePrompt convertito a REST geminiFetch (gemini-2.5-flash-lite, NO SDK che si appende → causa loop infinito gen; fallback a raw prompt) · watchdog 130s in generate() (overlay non resta mai appeso) · tab bar nascosta durante isGenerating (MNMTabBar legge store) · Home: foto main cambiabile (tap foto = pickMainPhoto) · back dettaglio analisi rispetta origine (param from=history → torna a Storico, non tab Analisi) · storico useFocusEffect (favorite/nuove gen aggiornate al focus) · slider BeforeAfter ridisegnato (linea sottile+glow gold + M&M centrato, no bordo) · removeChild crash web → layout-anim solo native
STEP 8.4   ✅ Result flow + lealtà rinforzata: fine generazione → redirect diretto a `/(tabs)/storico/[id]?from=home` (rimosso modal result da Home + stili/import orfani) · clearLastResult · storico/[id] back coerente con from (home|history) · **identity+pose lock potenziato** (buildEditInstruction: IDENTITY LOCK priorità max no younger/slimmer/model-like, POSE LOCK stessa posa/sguardo/inquadratura, clothing si adatta al corpo nella posa data — niente re-pose) · optimizePrompt vieta di alterare posa/stance
STEP 8.5   ✅ Rebrand + login nativo + brand asset: **rebrand completo Cartomanzia→Madame & Monsieur** (env.ts NAME/SCHEMES/PACKAGES/BUNDLE_IDS · app.config.ts owner praticantisokagakkai+projectId 6cc049d2…+slug madame-and-monsieur · app.json · package.json name · MMKV id storage.ts → madame-monsieur) · **login Google NATIVO** (@react-native-google-signin in index.tsx: configure webClientId + signIn → supabase.signInWithIdToken; web fallback signInWithOAuth window.location.origin; plugin in app.config.ts) · **brand asset M&M tricolore** (assets/brand/mnm-icon.svg Georgia bold-italic M rosa+& gold+M blu → scripts/gen-icons.mjs resvg-js → icon/adaptive/splash/favicon; stessa tricromia in BeforeAfterSlider knob + MnMWatermark) · **fix TS** (dev-auth rimossi gender_role/role + aggiunti referral_*/date_of_birth · revenuecat SubscriptionStatus→SubscriptionTier + tier premium→starter + descrizioni M&M · MNM.tsx GoldButton Fragment→array Stop) · typecheck pulito · **.gitignore: aggiunto .env** (non era ignorato!) · git init + primo commit · OTA preview pushato. **⚠️ TODO post-build:** SHA-1 → OAuth Client ID Android (login nativo su device dà DEVELOPER_ERROR senza) · ruotare chiavi Gemini (esposte in chat) · GOOGLE_ANDROID_CLIENT_ID su EAS env.
STEP 8 ⏳ Polish & Test: device fisico (expo prebuild per image-manipulator) · deeplink · RLS check · billing prod · budget block automatico
```

---

## Issues & Fixes (chiave)

**Setup/Build:** `atob` non in RN → decoder manuale storage.ts · `expo-file-system` da `/legacy` · AnimatedPressable a livello modulo · Metro web non risolve `.web.ts` → `config.resolver.platforms`+`--clear` · moduli nativi rompono web → file `.web.ts` stub (anche `require()` analizzato staticamente) · FFmpegKit in Expo Go → dynamic `require()` · captureRef React 19 → `React.RefObject<any>`.

**UI/Visual:** Glow cartone → SVG RadialGradient Ellipse · Gradient piatto → SVG LinearGradient+Rect · Gradient clip → `overflow:hidden`+matching radius · Gradient scompare → `makeMutable` fuori React cycle · Shimmer non sync → `makeMutable(0)` modulo-level singleton · TabBar overflow → `overflow:hidden`+paddingVertical:6 · Bottom card Home tagliata → ScrollView interno + contentContainerStyle · RoleStep CTA → `role={chosen}`.

**Storage/Avatar:** upload avatar bloccante con Alert · AvatarSlot renderizza `<Image>` se uri · storage.ts web branch fetch+blob · **avatar non visibile** ❌ bucket private 403 → ✅ tutti bucket public + RLS split (SELECT pubblica · write owner-only) · **save foto profilo** ❌ path fisso avatar.jpg → URL identico → cache → ✅ cache-bust `?v=Date.now()`.

**Auth/Routing/Onboarding:** onboarding "Sessione non trovata" → SQL+logout/login · updateUser upsert non update · RPC params `p_*` · **login flash /home poi rimbalzo** ❌ doppio onAuthStateChange → ✅ rimosso listener index.tsx (autorità unica _layout) · **"START" non apre SubModal** ❌ TOKEN_REFRESHED/USER_UPDATED ridirezionava → ✅ `onboardingInProgress` flag+guard · **goal stale** → `goalOverride` param · **back arrow invisibile a destra** → `alignSelf:'flex-start'` · **role switch swallowed errors** → `isSwitching`+`await refreshUser` PRIMA di flip+Alert reali.

**Generation/Analysis/Paywall:** preset prompt COMPLETO in TextInput, generate() skip Gemini se activePreset · deeplink → store prefill on mount · result modal `showResult && lastResult` · SubModal mandatory no X · **paywall analisi** out-of-credits → runAnalysis esegue ma locked, NO consume · storico merged `Promise.all` sort DESC · **referral univoco** `generate_referral_code()` retry 50 + trigger · **one-shot** UNIQUE referred_user_id · **cross-role anti-farming** referral step saltato in role-switch · **gen 429 limit:0** ❌ free tier immagini=0 → ✅ billing+chiave dedicata · **SDK remappa a preview** ❌ → ✅ REST diretta `v1beta/.../gemini-2.5-flash-image:generateContent` header `x-goog-api-key` · **1K forzato** `generationConfig.imageConfig.imageSize:'1K'` · usare NB1 `gemini-2.5-flash-image` (~€0.035) NO NB2/Pro · **analisi loader infinito** ❌ SDK `@google/generative-ai` si appende su RN/web senza abort → ✅ REST diretto + AbortController timeout 45s (gemini-analysis.ts) · **deeplink non precompilava** ❌ setDeeplinkPrompt usava macro `mix` inesistente (inputReady=false) + nessuna foto → ✅ macro `all` + prefill mainPhoto = foto analizzata · **gen loop infinito 2** ❌ optimizePrompt usava ancora SDK @google/generative-ai (si appende) → ✅ REST geminiFetch + watchdog 130s + result fire-and-forget · **risultato gen** ❌ modal su Home → ✅ redirect a storico/[id]?from=home · **volto/posa diversi** (outfit cambiava persona e posa) → ✅ IDENTITY LOCK (no younger/slimmer/model-like) + POSE LOCK (stessa posa/inquadratura, clothing si adatta al corpo dato) in buildEditInstruction + optimizePrompt · **spazio foto** → compressToJpeg 0.85 (native image-manipulator / web canvas) pre-upload · **Match Score** rimosso (era random) · watermark M&M overlay in-app (export brucia il suo).

**Web-safe / Cross-platform:** **`Alert.alert` multi-bottone non scatta su web** → `dialog.ts` (notify/confirm/choose → window.* su web, Alert.alert native) · **`expo-file-system.readAsStringAsync` non su web** → `Platform.OS==='web'` fetch+FileReader, native require lazy, upload data-URI diretto · **encoding corrotto da PS `-replace`** → riparare con Edit tool UTF-8, evitare PS per caratteri speciali · easing warning web innocui.

**Role-switch (2° profilo):** **Back→campi vuoti** ❌ commit active_role subito → ✅ no DB write iniziale, role param a onboarding, commit solo a handleFinish · **step salta/contatore errato** → step /04 (props stepNumber/stepTotal) · **"Start" non reindirizza** ❌ refreshUser prima del redirect race → ✅ redirect PRIMA, poi refreshUser in setTimeout(0) · **upload avatar appeso blocca Start web** → Promise.race timeout 20s · **theme Madame anche se Monsieur fuori tabs** ❌ useRole default madame → ✅ role da user.active_role + T[role] · onboarding ricomincia su refresh web (solo web, accettato).

**Export:** Loading overlay rgba(13,10,30,0.95)+Activity · Export image watermarkCapture offscreen 1080×1920 + `collapsable={false}` · Video FFmpeg `-loop 1 -i img` + `crop` reveal L→R · BeforeAfterSlider Gesture.Pan + clipping.
