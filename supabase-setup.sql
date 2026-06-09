-- ═══════════════════════════════════════════════════════════════════
-- Madame & Monsieur — Supabase Setup Completo
-- Esegui questo SQL nel Supabase SQL Editor
-- Supporta tutte le schermate: Auth, Onboarding, Home, Analisi, Storico, Impostazioni
-- ═══════════════════════════════════════════════════════════════════

-- ───────────────────────────────────────────────────────────────────
-- 1. TABELLA USERS — profilo + onboarding + subscription
-- ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  name TEXT,
  avatar_url TEXT,
  user_photo TEXT,                 -- foto principale per generazioni (volto reale)
  body_photo TEXT,                 -- foto intera per Body Type analysis

  -- Onboarding fields
  gender_role TEXT CHECK (gender_role IN ('madame', 'monsieur')),
  active_role TEXT CHECK (active_role IN ('madame', 'monsieur')),
  role_completed BOOLEAN DEFAULT FALSE,
  onboarding_interests TEXT[] DEFAULT '{}',
  onboarding_style TEXT,
  onboarding_goal TEXT,

  -- Subscription & usage tracking
  subscription_tier TEXT DEFAULT 'free' CHECK (subscription_tier IN ('free', 'starter', 'pro', 'vip')),
  subscription_renewal_date TIMESTAMPTZ,
  revenuecat_id TEXT,
  generations_remaining INT DEFAULT 3,
  analyses_remaining INT DEFAULT 0,
  glow_up_score INT DEFAULT 0 CHECK (glow_up_score BETWEEN 0 AND 100),

  -- Settings
  language TEXT DEFAULT 'en' CHECK (language IN ('en', 'it', 'fr', 'es', 'de')),
  notifications_enabled BOOLEAN DEFAULT TRUE,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_active_role ON public.users(active_role);
CREATE INDEX IF NOT EXISTS idx_users_tier ON public.users(subscription_tier);

-- ───────────────────────────────────────────────────────────────────
-- 2. TABELLA GENERATIONS — output di Nanobana (Home tab + Storico tab)
-- ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.generations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('madame', 'monsieur')),

  -- Categorizzazione (4 macro-categorie)
  macro_category TEXT NOT NULL CHECK (macro_category IN ('hair_face', 'makeup_skin', 'style_outfit', 'body_art')),
  category TEXT NOT NULL,           -- es: 'hair', 'makeup', 'eyewear', 'tattoos'
  subcategory TEXT,                  -- es: 'color', 'style', 'all'

  -- Input
  original_photo TEXT NOT NULL,      -- URL/path della foto principale
  reference_photos JSONB DEFAULT '[]'::jsonb, -- max 5 foto riferimento
  user_prompt TEXT,                  -- prompt scritto dall'utente o preset name
  optimized_prompt TEXT,             -- prompt ottimizzato da Gemini
  preset_used TEXT,                  -- nome preset se selezionato (es: "Bob Cut")

  -- Output
  generated_photo TEXT,              -- URL della foto generata
  profile_match_score INT CHECK (profile_match_score BETWEEN 0 AND 100),

  -- Engagement / cleanup
  is_saved BOOLEAN DEFAULT FALSE,
  is_shared BOOLEAN DEFAULT FALSE,
  is_deleted BOOLEAN DEFAULT FALSE,
  exported_video_url TEXT,
  exported_image_url TEXT,

  -- Metadata
  api_cost_eur NUMERIC(6,4) DEFAULT 0.03,
  generation_time_ms INT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_generations_user_role ON public.generations(user_id, role) WHERE is_deleted = FALSE;
CREATE INDEX IF NOT EXISTS idx_generations_created ON public.generations(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_generations_category ON public.generations(macro_category, category);

-- ───────────────────────────────────────────────────────────────────
-- 3. TABELLA ANALYSES — risultati AI (Tab Analisi)
-- ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('madame', 'monsieur')),

  -- Tipo analisi (4 macro-aree)
  type TEXT NOT NULL CHECK (type IN ('color_analysis', 'glow_up_guide', 'body_type', 'skincare')),

  -- Input
  source_photo TEXT,                 -- foto usata per l'analisi (avatar o body)

  -- Output strutturato
  result JSONB NOT NULL,             -- JSON con tutti i dettagli dell'analisi
  -- Esempio result per color_analysis:
  --   { "season": "Summer", "top_palette": [...], "avoid_colors": [...],
  --     "tips_makeup": "...", "tips_hair": "...", "tips_outfit": "..." }

  -- Consigli cliccabili (deeplink → Home con prompt pre-compilato)
  click_suggestions JSONB DEFAULT '[]'::jsonb,
  -- Esempio: [{ "label": "Bob medio", "category": "hair", "prompt": "..." }]

  is_completed BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Unique: un solo risultato per tipo+ruolo+utente (si aggiorna invece di duplicare)
  UNIQUE (user_id, role, type)
);

CREATE INDEX IF NOT EXISTS idx_analyses_user_role ON public.analyses(user_id, role);

-- ───────────────────────────────────────────────────────────────────
-- 4. TABELLA SUBSCRIPTION_LOGS — storico abbonamenti (RevenueCat)
-- ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.subscription_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,

  tier TEXT NOT NULL CHECK (tier IN ('free', 'starter', 'pro', 'vip')),
  event_type TEXT NOT NULL CHECK (event_type IN ('initial', 'renewal', 'upgrade', 'downgrade', 'cancel', 'expire')),
  generations_allocated INT NOT NULL,
  analyses_allocated INT NOT NULL,
  amount_eur NUMERIC(6,2),

  renewal_date TIMESTAMPTZ,
  revenuecat_event_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sublog_user ON public.subscription_logs(user_id, created_at DESC);

-- ───────────────────────────────────────────────────────────────────
-- 5. TABELLA FAVORITES — preset personalizzati / look salvati dell'utente
-- ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  generation_id UUID REFERENCES public.generations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('madame', 'monsieur')),
  custom_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_favorites_user ON public.favorites(user_id, role);

-- ───────────────────────────────────────────────────────────────────
-- 6. STORAGE BUCKETS — foto utente, generate, riferimento, esportazioni
-- ───────────────────────────────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('user-photos', 'user-photos', false, 10485760, ARRAY['image/jpeg','image/png','image/webp']),
  ('generations', 'generations', false, 10485760, ARRAY['image/jpeg','image/png','image/webp']),
  ('reference-photos', 'reference-photos', false, 10485760, ARRAY['image/jpeg','image/png','image/webp']),
  ('exports', 'exports', false, 52428800, ARRAY['image/jpeg','image/png','image/webp','video/mp4'])
ON CONFLICT (id) DO NOTHING;

-- ───────────────────────────────────────────────────────────────────
-- 7. RLS POLICIES — sicurezza riga per riga
-- ───────────────────────────────────────────────────────────────────

-- USERS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own profile" ON public.users;
CREATE POLICY "Users read own profile" ON public.users FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users update own profile" ON public.users;
CREATE POLICY "Users update own profile" ON public.users FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users insert own profile" ON public.users;
CREATE POLICY "Users insert own profile" ON public.users FOR INSERT WITH CHECK (auth.uid() = id);

-- GENERATIONS
ALTER TABLE public.generations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own generations" ON public.generations;
CREATE POLICY "Users manage own generations" ON public.generations FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ANALYSES
ALTER TABLE public.analyses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own analyses" ON public.analyses;
CREATE POLICY "Users manage own analyses" ON public.analyses FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- SUBSCRIPTION_LOGS
ALTER TABLE public.subscription_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own subscription logs" ON public.subscription_logs;
CREATE POLICY "Users read own subscription logs" ON public.subscription_logs FOR SELECT
  USING (auth.uid() = user_id);

-- FAVORITES
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own favorites" ON public.favorites;
CREATE POLICY "Users manage own favorites" ON public.favorites FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- STORAGE policies
DROP POLICY IF EXISTS "Users access own user-photos" ON storage.objects;
CREATE POLICY "Users access own user-photos" ON storage.objects FOR ALL
  USING (bucket_id = 'user-photos' AND auth.uid()::text = (storage.foldername(name))[1])
  WITH CHECK (bucket_id = 'user-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users access own generations" ON storage.objects;
CREATE POLICY "Users access own generations" ON storage.objects FOR ALL
  USING (bucket_id = 'generations' AND auth.uid()::text = (storage.foldername(name))[1])
  WITH CHECK (bucket_id = 'generations' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users access own reference-photos" ON storage.objects;
CREATE POLICY "Users access own reference-photos" ON storage.objects FOR ALL
  USING (bucket_id = 'reference-photos' AND auth.uid()::text = (storage.foldername(name))[1])
  WITH CHECK (bucket_id = 'reference-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users access own exports" ON storage.objects;
CREATE POLICY "Users access own exports" ON storage.objects FOR ALL
  USING (bucket_id = 'exports' AND auth.uid()::text = (storage.foldername(name))[1])
  WITH CHECK (bucket_id = 'exports' AND auth.uid()::text = (storage.foldername(name))[1]);

-- ───────────────────────────────────────────────────────────────────
-- 8. TRIGGER — auto-crea riga users al login Google
-- ───────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, email, name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ───────────────────────────────────────────────────────────────────
-- 9. TRIGGER — auto-update di updated_at
-- ───────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS users_touch_updated ON public.users;
CREATE TRIGGER users_touch_updated BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS analyses_touch_updated ON public.analyses;
CREATE TRIGGER analyses_touch_updated BEFORE UPDATE ON public.analyses
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ───────────────────────────────────────────────────────────────────
-- 10. FUNCTION — decrementa utilizzi dopo generazione/analisi riuscita
-- ───────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.consume_generation(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  remaining INT;
BEGIN
  SELECT generations_remaining INTO remaining FROM public.users WHERE id = p_user_id;
  IF remaining IS NULL OR remaining <= 0 THEN
    RETURN FALSE;
  END IF;
  UPDATE public.users SET generations_remaining = generations_remaining - 1 WHERE id = p_user_id;
  RETURN TRUE;
END;
$$;

CREATE OR REPLACE FUNCTION public.consume_analysis(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  tier TEXT;
  remaining INT;
BEGIN
  SELECT subscription_tier, analyses_remaining INTO tier, remaining FROM public.users WHERE id = p_user_id;

  -- Pro e VIP hanno analisi illimitate
  IF tier IN ('pro', 'vip') THEN
    RETURN TRUE;
  END IF;

  IF remaining IS NULL OR remaining <= 0 THEN
    RETURN FALSE;
  END IF;
  UPDATE public.users SET analyses_remaining = analyses_remaining - 1 WHERE id = p_user_id;
  RETURN TRUE;
END;
$$;

-- ───────────────────────────────────────────────────────────────────
-- 11. FUNCTION — incremento Glow Up Score
-- ───────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.bump_glow_up_score(p_user_id UUID, p_delta INT DEFAULT 1)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_score INT;
BEGIN
  UPDATE public.users
  SET glow_up_score = LEAST(100, GREATEST(0, glow_up_score + p_delta))
  WHERE id = p_user_id
  RETURNING glow_up_score INTO new_score;
  RETURN new_score;
END;
$$;

-- ───────────────────────────────────────────────────────────────────
-- 12. FUNCTION — refill mensile utilizzi (chiamata da RevenueCat webhook)
-- ───────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.refill_subscription(
  p_user_id UUID,
  p_tier TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_gens INT;
  v_anal INT;
BEGIN
  v_gens := CASE p_tier
    WHEN 'free' THEN 3
    WHEN 'starter' THEN 20
    WHEN 'pro' THEN 100
    WHEN 'vip' THEN 99999
    ELSE 3
  END;
  v_anal := CASE p_tier
    WHEN 'free' THEN 0
    WHEN 'starter' THEN 1
    WHEN 'pro' THEN 99999
    WHEN 'vip' THEN 99999
    ELSE 0
  END;

  UPDATE public.users
  SET subscription_tier = p_tier,
      generations_remaining = v_gens,
      analyses_remaining = v_anal,
      subscription_renewal_date = NOW() + INTERVAL '1 month'
  WHERE id = p_user_id;

  INSERT INTO public.subscription_logs (user_id, tier, event_type, generations_allocated, analyses_allocated, renewal_date)
  VALUES (p_user_id, p_tier, 'renewal', v_gens, v_anal, NOW() + INTERVAL '1 month');
END;
$$;

-- ═══════════════════════════════════════════════════════════════════
-- ✅ SETUP COMPLETO
--
-- Tabelle create:
--   • users               → profilo, onboarding, subscription, glow_up_score
--   • generations         → output Nanobana (Home + Storico)
--   • analyses            → output Gemini (Tab Analisi)
--   • subscription_logs   → storico abbonamenti RevenueCat
--   • favorites           → look preferiti dell'utente
--
-- Storage buckets:
--   • user-photos         → foto avatar/profilo
--   • generations         → foto generate
--   • reference-photos    → foto riferimento (max 5 per gen)
--   • exports             → video/immagini esportate con watermark
--
-- Funzioni utility:
--   • handle_new_user()   → crea riga users al primo login Google
--   • consume_generation/analysis → decrementa utilizzi atomicamente
--   • bump_glow_up_score  → incrementa score (0-100)
--   • refill_subscription → ricarica utilizzi al rinnovo mensile
--
-- Sicurezza:
--   • RLS attivo su tutte le tabelle
--   • Ogni utente vede SOLO i suoi dati
--   • Storage isolato per uid (folder convention: {user_id}/...)
-- ═══════════════════════════════════════════════════════════════════
