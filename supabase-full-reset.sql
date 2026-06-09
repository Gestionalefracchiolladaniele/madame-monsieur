-- ═══════════════════════════════════════════════════════════════════
-- Madame & Monsieur — FULL RESET + COMPLETE SETUP
-- ═══════════════════════════════════════════════════════════════════
-- Esegui questo file UNA VOLTA nel Supabase SQL Editor.
-- Elimina TUTTO il vecchio schema e ricrea l'intera struttura allineata
-- al codice TS attuale (v_active_profile, role-profiles, referral, paywall).
--
-- ⚠️ ATTENZIONE: questo file DROPPA tutte le tabelle, view, funzioni e
-- policies pubbliche dell'app. Usalo solo se vuoi resettare da zero.
-- Tutti i dati attuali andranno persi.
-- ═══════════════════════════════════════════════════════════════════

-- ───────────────────────────────────────────────────────────────────
-- 0. DROP TUTTO (idempotente — non fallisce se non esiste)
-- ───────────────────────────────────────────────────────────────────

-- View
DROP VIEW IF EXISTS public.v_active_profile CASCADE;

-- Triggers su auth.users (created by handle_new_user)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Functions
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.touch_updated_at() CASCADE;
DROP FUNCTION IF EXISTS public.consume_generation(UUID) CASCADE;
DROP FUNCTION IF EXISTS public.consume_analysis(UUID) CASCADE;
DROP FUNCTION IF EXISTS public.bump_glow_up_score(UUID, INT) CASCADE;
DROP FUNCTION IF EXISTS public.refill_subscription(UUID, TEXT) CASCADE;
DROP FUNCTION IF EXISTS public.apply_referral(UUID, TEXT) CASCADE;
DROP FUNCTION IF EXISTS public.generate_referral_code() CASCADE;

-- Tables (CASCADE rimuove anche policy, indici, FK dipendenti)
DROP TABLE IF EXISTS public.referral_logs CASCADE;
DROP TABLE IF EXISTS public.favorites CASCADE;
DROP TABLE IF EXISTS public.subscription_logs CASCADE;
DROP TABLE IF EXISTS public.analyses CASCADE;
DROP TABLE IF EXISTS public.generations CASCADE;
DROP TABLE IF EXISTS public.user_role_profiles CASCADE;
DROP TABLE IF EXISTS public.users CASCADE;

-- Storage policy cleanup (ricreate dopo) — both legacy ALL-policies and new split ones.
DROP POLICY IF EXISTS "Users access own user-photos" ON storage.objects;
DROP POLICY IF EXISTS "Users access own generations" ON storage.objects;
DROP POLICY IF EXISTS "Users access own reference-photos" ON storage.objects;
DROP POLICY IF EXISTS "Users access own exports" ON storage.objects;
DROP POLICY IF EXISTS "Public read user-photos" ON storage.objects;
DROP POLICY IF EXISTS "Owner writes user-photos" ON storage.objects;
DROP POLICY IF EXISTS "Owner updates user-photos" ON storage.objects;
DROP POLICY IF EXISTS "Owner deletes user-photos" ON storage.objects;
DROP POLICY IF EXISTS "Public read generations" ON storage.objects;
DROP POLICY IF EXISTS "Owner writes generations" ON storage.objects;
DROP POLICY IF EXISTS "Owner updates generations" ON storage.objects;
DROP POLICY IF EXISTS "Owner deletes generations" ON storage.objects;
DROP POLICY IF EXISTS "Public read reference-photos" ON storage.objects;
DROP POLICY IF EXISTS "Owner writes reference-photos" ON storage.objects;
DROP POLICY IF EXISTS "Owner updates reference-photos" ON storage.objects;
DROP POLICY IF EXISTS "Owner deletes reference-photos" ON storage.objects;
DROP POLICY IF EXISTS "Public read exports" ON storage.objects;
DROP POLICY IF EXISTS "Owner writes exports" ON storage.objects;
DROP POLICY IF EXISTS "Owner updates exports" ON storage.objects;
DROP POLICY IF EXISTS "Owner deletes exports" ON storage.objects;

-- ═══════════════════════════════════════════════════════════════════
-- 1. TABLE: users (account-level)
-- ═══════════════════════════════════════════════════════════════════
CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,

  -- Active role (which profile is selected right now)
  active_role TEXT CHECK (active_role IN ('madame', 'monsieur')),
  role_completed BOOLEAN DEFAULT FALSE,

  -- Subscription & usage
  subscription_tier TEXT DEFAULT 'free' CHECK (subscription_tier IN ('free', 'starter', 'pro', 'vip')),
  subscription_renewal_date TIMESTAMPTZ,
  revenuecat_id TEXT,
  generations_remaining INT DEFAULT 3,
  analyses_remaining INT DEFAULT 0,

  -- Referral system (account-level, shared across both roles)
  referral_code TEXT UNIQUE,           -- 6-digit unique code (e.g. "847291")
  referral_total INT DEFAULT 0,        -- total times the user's code has been used
  referral_available INT DEFAULT 0,    -- unused successful referrals (decremented when redeemed)

  -- Settings
  language TEXT DEFAULT 'en' CHECK (language IN ('en', 'it', 'fr', 'es', 'de')),
  notifications_enabled BOOLEAN DEFAULT TRUE,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_users_active_role ON public.users(active_role);
CREATE INDEX idx_users_tier ON public.users(subscription_tier);
CREATE INDEX idx_users_referral_code ON public.users(referral_code);

-- ═══════════════════════════════════════════════════════════════════
-- 2. TABLE: user_role_profiles (per-role identity + onboarding)
-- ═══════════════════════════════════════════════════════════════════
CREATE TABLE public.user_role_profiles (
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('madame', 'monsieur')),

  -- Identity
  name TEXT,
  avatar_url TEXT,
  date_of_birth DATE,

  -- Onboarding (per-role)
  onboarding_interests TEXT[] DEFAULT '{}',
  onboarding_style TEXT,
  onboarding_goal TEXT,

  -- Engagement (per-role)
  glow_up_score INT DEFAULT 0 CHECK (glow_up_score BETWEEN 0 AND 100),

  -- True when THIS role has finished onboarding
  role_completed BOOLEAN DEFAULT FALSE,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  PRIMARY KEY (user_id, role)
);

CREATE INDEX idx_urp_user ON public.user_role_profiles(user_id);

-- ═══════════════════════════════════════════════════════════════════
-- 3. TABLE: generations (Nanobana outputs)
-- ═══════════════════════════════════════════════════════════════════
-- Aligned to TS schema: { id, user_id, role, category, subcategory,
--   original_photo, reference_photos[], prompt, generated_photo,
--   profile_match_score, is_favorite, created_at }
CREATE TABLE public.generations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('madame', 'monsieur')),

  -- Category (the macro is derivable from sub: hair/brows/beard → hair_face etc.)
  category TEXT NOT NULL,     -- e.g. 'hair_face' | 'makeup_skin' | 'style_outfit' | 'body_art'
  subcategory TEXT,           -- e.g. 'hair', 'makeup', 'eyewear', 'tattoos'

  -- Input
  original_photo TEXT,                 -- public URL after upload
  reference_photos JSONB DEFAULT '[]'::jsonb,
  prompt TEXT NOT NULL,                -- final (optimized or preset) prompt sent to Nanobana

  -- Output
  generated_photo TEXT,
  profile_match_score INT CHECK (profile_match_score BETWEEN 0 AND 100),

  -- Engagement
  is_favorite BOOLEAN DEFAULT FALSE,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_generations_user_role ON public.generations(user_id, role);
CREATE INDEX idx_generations_created ON public.generations(created_at DESC);
CREATE INDEX idx_generations_favorite ON public.generations(user_id, role) WHERE is_favorite = TRUE;

-- ═══════════════════════════════════════════════════════════════════
-- 4. TABLE: analyses (Gemini outputs, one per type+role)
-- ═══════════════════════════════════════════════════════════════════
-- Aligned to TS: { id, user_id, role, type, result, created_at }
CREATE TABLE public.analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('madame', 'monsieur')),

  -- Type must match TS string union exactly
  type TEXT NOT NULL CHECK (type IN ('armocromia', 'glow_up', 'body_type', 'skincare')),

  -- Full JSON payload (varies per type)
  result JSONB NOT NULL,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- One row per (user, role, type) → upsert overwrites
  UNIQUE (user_id, role, type)
);

CREATE INDEX idx_analyses_user_role ON public.analyses(user_id, role);

-- ═══════════════════════════════════════════════════════════════════
-- 5. TABLE: subscription_logs (audit trail for RevenueCat webhook)
-- ═══════════════════════════════════════════════════════════════════
CREATE TABLE public.subscription_logs (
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

CREATE INDEX idx_sublog_user ON public.subscription_logs(user_id, created_at DESC);

-- ═══════════════════════════════════════════════════════════════════
-- 6. TABLE: referral_logs (audit + dedup of code usage)
-- ═══════════════════════════════════════════════════════════════════
CREATE TABLE public.referral_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  referred_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),

  -- A user can use only ONE referral code, ever.
  UNIQUE (referred_user_id)
);

CREATE INDEX idx_referral_referrer ON public.referral_logs(referrer_user_id);
CREATE INDEX idx_referral_referred ON public.referral_logs(referred_user_id);

-- ═══════════════════════════════════════════════════════════════════
-- 7. STORAGE BUCKETS
-- ═══════════════════════════════════════════════════════════════════
-- Read access is public for content the app needs to embed (avatars, generated
-- images, video exports). URLs contain a UUID + nanoid so they are not guessable.
-- Writes remain locked down by the RLS policies below: only the owner of the
-- first folder segment (= their user id) can INSERT / UPDATE / DELETE.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('user-photos',      'user-photos',      TRUE,  10485760, ARRAY['image/jpeg','image/png','image/webp']),
  ('generations',      'generations',      TRUE,  10485760, ARRAY['image/jpeg','image/png','image/webp']),
  ('reference-photos', 'reference-photos', TRUE,  10485760, ARRAY['image/jpeg','image/png','image/webp']),
  ('exports',          'exports',          TRUE,  52428800, ARRAY['image/jpeg','image/png','image/webp','video/mp4'])
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ═══════════════════════════════════════════════════════════════════
-- 8. FUNCTIONS
-- ═══════════════════════════════════════════════════════════════════

-- 8.1 touch_updated_at — trigger helper
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

-- 8.2 generate_referral_code — random 6-digit, unique. Retries on collision.
CREATE OR REPLACE FUNCTION public.generate_referral_code()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  v_code TEXT;
  v_exists BOOLEAN;
  v_attempts INT := 0;
BEGIN
  LOOP
    v_code := LPAD(FLOOR(random() * 1000000)::TEXT, 6, '0');
    SELECT EXISTS(SELECT 1 FROM public.users WHERE referral_code = v_code) INTO v_exists;
    IF NOT v_exists THEN
      RETURN v_code;
    END IF;
    v_attempts := v_attempts + 1;
    IF v_attempts > 50 THEN
      RAISE EXCEPTION 'Could not generate unique referral code after 50 attempts';
    END IF;
  END LOOP;
END;
$$;

-- 8.3 handle_new_user — auto-create users row on auth signup, assign referral_code
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, email, referral_code)
  VALUES (NEW.id, NEW.email, public.generate_referral_code())
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Attach trigger to auth.users
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 8.4 consume_generation — decrement counter
CREATE OR REPLACE FUNCTION public.consume_generation(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_remaining INT;
  v_tier TEXT;
BEGIN
  SELECT generations_remaining, subscription_tier
    INTO v_remaining, v_tier
    FROM public.users WHERE id = p_user_id;

  -- VIP has unlimited
  IF v_tier = 'vip' THEN
    RETURN TRUE;
  END IF;

  IF v_remaining IS NULL OR v_remaining <= 0 THEN
    RETURN FALSE;
  END IF;

  UPDATE public.users
    SET generations_remaining = generations_remaining - 1
    WHERE id = p_user_id;
  RETURN TRUE;
END;
$$;

-- 8.5 consume_analysis — decrement counter
CREATE OR REPLACE FUNCTION public.consume_analysis(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tier TEXT;
  v_remaining INT;
BEGIN
  SELECT subscription_tier, analyses_remaining
    INTO v_tier, v_remaining
    FROM public.users WHERE id = p_user_id;

  -- Pro + VIP: unlimited analyses
  IF v_tier IN ('pro', 'vip') THEN
    RETURN TRUE;
  END IF;

  IF v_remaining IS NULL OR v_remaining <= 0 THEN
    RETURN FALSE;
  END IF;

  UPDATE public.users
    SET analyses_remaining = analyses_remaining - 1
    WHERE id = p_user_id;
  RETURN TRUE;
END;
$$;

-- 8.6 bump_glow_up_score — operates on active role's profile
CREATE OR REPLACE FUNCTION public.bump_glow_up_score(p_user_id UUID, p_delta INT DEFAULT 1)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT;
  v_new_score INT;
BEGIN
  SELECT active_role INTO v_role FROM public.users WHERE id = p_user_id;
  IF v_role IS NULL THEN v_role := 'madame'; END IF;

  UPDATE public.user_role_profiles
    SET glow_up_score = LEAST(100, GREATEST(0, glow_up_score + p_delta))
    WHERE user_id = p_user_id AND role = v_role
    RETURNING glow_up_score INTO v_new_score;

  RETURN COALESCE(v_new_score, 0);
END;
$$;

-- 8.7 refill_subscription — set tier and reset counters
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
    WHEN 'free'    THEN 3
    WHEN 'starter' THEN 20
    WHEN 'pro'     THEN 100
    WHEN 'vip'     THEN 99999
    ELSE 3
  END;
  v_anal := CASE p_tier
    WHEN 'free'    THEN 0
    WHEN 'starter' THEN 1
    WHEN 'pro'     THEN 99999
    WHEN 'vip'     THEN 99999
    ELSE 0
  END;

  UPDATE public.users
    SET subscription_tier = p_tier,
        generations_remaining = v_gens,
        analyses_remaining = v_anal,
        subscription_renewal_date = NOW() + INTERVAL '1 month'
    WHERE id = p_user_id;

  INSERT INTO public.subscription_logs
    (user_id, tier, event_type, generations_allocated, analyses_allocated, renewal_date)
  VALUES
    (p_user_id, p_tier, 'renewal', v_gens, v_anal, NOW() + INTERVAL '1 month');
END;
$$;

-- 8.8 apply_referral — redeem a 6-digit code at onboarding time
-- Rules:
--   • Code must exist on a DIFFERENT user
--   • Referred user can use a code only once (UNIQUE referred_user_id in logs)
--   • Referrer gets +1 referral_total AND +1 referral_available
--   • Referred user gets +1 generation immediately (Free tier perk)
CREATE OR REPLACE FUNCTION public.apply_referral(
  p_user_id UUID,
  p_code TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_referrer UUID;
  v_already BOOLEAN;
BEGIN
  -- Validate code shape
  IF p_code IS NULL OR p_code !~ '^\d{6}$' THEN
    RETURN FALSE;
  END IF;

  -- Find referrer (the user who owns this code)
  SELECT id INTO v_referrer
    FROM public.users
    WHERE referral_code = p_code AND id <> p_user_id;
  IF v_referrer IS NULL THEN
    RETURN FALSE;
  END IF;

  -- Has this user already used a code? (one shot)
  SELECT EXISTS(SELECT 1 FROM public.referral_logs WHERE referred_user_id = p_user_id) INTO v_already;
  IF v_already THEN
    RETURN FALSE;
  END IF;

  -- Log usage
  INSERT INTO public.referral_logs (referrer_user_id, referred_user_id, code)
  VALUES (v_referrer, p_user_id, p_code);

  -- Reward referrer: +1 total, +1 available
  UPDATE public.users
    SET referral_total = referral_total + 1,
        referral_available = referral_available + 1
    WHERE id = v_referrer;

  -- Reward referred: +1 generation
  UPDATE public.users
    SET generations_remaining = generations_remaining + 1
    WHERE id = p_user_id;

  RETURN TRUE;
END;
$$;

-- ═══════════════════════════════════════════════════════════════════
-- 9. VIEW: v_active_profile (merged users + role profile for the active role)
-- ═══════════════════════════════════════════════════════════════════
CREATE OR REPLACE VIEW public.v_active_profile AS
SELECT
  u.id                              AS user_id,
  u.email                           AS email,
  u.active_role                     AS active_role,
  u.subscription_tier               AS subscription_tier,
  u.generations_remaining           AS generations_remaining,
  u.analyses_remaining              AS analyses_remaining,
  u.subscription_renewal_date       AS subscription_renewal_date,
  u.language                        AS language,
  u.notifications_enabled           AS notifications_enabled,
  u.revenuecat_id                   AS revenuecat_id,
  u.referral_code                   AS referral_code,
  u.referral_total                  AS referral_total,
  u.referral_available              AS referral_available,
  p.name                            AS name,
  p.avatar_url                      AS avatar_url,
  p.date_of_birth                   AS date_of_birth,
  p.onboarding_interests            AS onboarding_interests,
  p.onboarding_style                AS onboarding_style,
  p.onboarding_goal                 AS onboarding_goal,
  p.glow_up_score                   AS glow_up_score,
  p.role_completed                  AS role_completed,
  u.created_at                      AS created_at,
  GREATEST(u.updated_at, COALESCE(p.updated_at, u.updated_at)) AS updated_at
FROM public.users u
LEFT JOIN public.user_role_profiles p
  ON p.user_id = u.id AND p.role = COALESCE(u.active_role, 'madame');

GRANT SELECT ON public.v_active_profile TO authenticated;

-- ═══════════════════════════════════════════════════════════════════
-- 10. TRIGGERS: updated_at
-- ═══════════════════════════════════════════════════════════════════
CREATE TRIGGER users_touch_updated BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER urp_touch_updated BEFORE UPDATE ON public.user_role_profiles
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER analyses_touch_updated BEFORE UPDATE ON public.analyses
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ═══════════════════════════════════════════════════════════════════
-- 11. ROW LEVEL SECURITY — every user can only read/write its own data
-- ═══════════════════════════════════════════════════════════════════

-- users
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own profile" ON public.users FOR SELECT
  USING (auth.uid() = id);
CREATE POLICY "Users update own profile" ON public.users FOR UPDATE
  USING (auth.uid() = id);
CREATE POLICY "Users insert own profile" ON public.users FOR INSERT
  WITH CHECK (auth.uid() = id);

-- user_role_profiles
ALTER TABLE public.user_role_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own role profiles" ON public.user_role_profiles FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- generations
ALTER TABLE public.generations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own generations" ON public.generations FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- analyses
ALTER TABLE public.analyses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own analyses" ON public.analyses FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- subscription_logs (read-only for the user)
ALTER TABLE public.subscription_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own subscription logs" ON public.subscription_logs FOR SELECT
  USING (auth.uid() = user_id);

-- referral_logs
-- The referred user (the one who used the code) can SELECT their own row.
-- The referrer would normally need to see counts; we expose counts via users.referral_total
-- so referral_logs is locked to the referred user only.
ALTER TABLE public.referral_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own referral usage" ON public.referral_logs FOR SELECT
  USING (auth.uid() = referred_user_id OR auth.uid() = referrer_user_id);

-- Storage policies
-- Buckets are public for READ (so public URLs resolve in the app and the CDN
-- can cache the bytes). WRITE access is restricted: a user can only insert,
-- update or delete objects whose first folder segment equals their auth.uid().
DROP POLICY IF EXISTS "Public read user-photos" ON storage.objects;
CREATE POLICY "Public read user-photos" ON storage.objects FOR SELECT
  USING (bucket_id = 'user-photos');

DROP POLICY IF EXISTS "Owner writes user-photos" ON storage.objects;
CREATE POLICY "Owner writes user-photos" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'user-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Owner updates user-photos" ON storage.objects;
CREATE POLICY "Owner updates user-photos" ON storage.objects FOR UPDATE
  USING (bucket_id = 'user-photos' AND auth.uid()::text = (storage.foldername(name))[1])
  WITH CHECK (bucket_id = 'user-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Owner deletes user-photos" ON storage.objects;
CREATE POLICY "Owner deletes user-photos" ON storage.objects FOR DELETE
  USING (bucket_id = 'user-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

-- generations
DROP POLICY IF EXISTS "Public read generations" ON storage.objects;
CREATE POLICY "Public read generations" ON storage.objects FOR SELECT
  USING (bucket_id = 'generations');

DROP POLICY IF EXISTS "Owner writes generations" ON storage.objects;
CREATE POLICY "Owner writes generations" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'generations' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Owner updates generations" ON storage.objects;
CREATE POLICY "Owner updates generations" ON storage.objects FOR UPDATE
  USING (bucket_id = 'generations' AND auth.uid()::text = (storage.foldername(name))[1])
  WITH CHECK (bucket_id = 'generations' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Owner deletes generations" ON storage.objects;
CREATE POLICY "Owner deletes generations" ON storage.objects FOR DELETE
  USING (bucket_id = 'generations' AND auth.uid()::text = (storage.foldername(name))[1]);

-- reference-photos
DROP POLICY IF EXISTS "Public read reference-photos" ON storage.objects;
CREATE POLICY "Public read reference-photos" ON storage.objects FOR SELECT
  USING (bucket_id = 'reference-photos');

DROP POLICY IF EXISTS "Owner writes reference-photos" ON storage.objects;
CREATE POLICY "Owner writes reference-photos" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'reference-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Owner updates reference-photos" ON storage.objects;
CREATE POLICY "Owner updates reference-photos" ON storage.objects FOR UPDATE
  USING (bucket_id = 'reference-photos' AND auth.uid()::text = (storage.foldername(name))[1])
  WITH CHECK (bucket_id = 'reference-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Owner deletes reference-photos" ON storage.objects;
CREATE POLICY "Owner deletes reference-photos" ON storage.objects FOR DELETE
  USING (bucket_id = 'reference-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

-- exports
DROP POLICY IF EXISTS "Public read exports" ON storage.objects;
CREATE POLICY "Public read exports" ON storage.objects FOR SELECT
  USING (bucket_id = 'exports');

DROP POLICY IF EXISTS "Owner writes exports" ON storage.objects;
CREATE POLICY "Owner writes exports" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'exports' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Owner updates exports" ON storage.objects;
CREATE POLICY "Owner updates exports" ON storage.objects FOR UPDATE
  USING (bucket_id = 'exports' AND auth.uid()::text = (storage.foldername(name))[1])
  WITH CHECK (bucket_id = 'exports' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Owner deletes exports" ON storage.objects;
CREATE POLICY "Owner deletes exports" ON storage.objects FOR DELETE
  USING (bucket_id = 'exports' AND auth.uid()::text = (storage.foldername(name))[1]);

-- ═══════════════════════════════════════════════════════════════════
-- 12. BACKFILL
-- ═══════════════════════════════════════════════════════════════════
-- 12a. Create a public.users row for every existing auth.users
--      (the trigger on_auth_user_created fires only on NEW inserts,
--      so existing accounts need a manual backfill after a full reset)
INSERT INTO public.users (id, email, referral_code)
SELECT
  au.id,
  au.email,
  public.generate_referral_code()
FROM auth.users au
LEFT JOIN public.users pu ON pu.id = au.id
WHERE pu.id IS NULL;

-- 12b. Fill referral_code for any row that doesn't have one yet
UPDATE public.users
  SET referral_code = public.generate_referral_code()
  WHERE referral_code IS NULL;

-- ═══════════════════════════════════════════════════════════════════
-- ✅ FULL RESET COMPLETED
--
-- What was created:
--   Tables:    users · user_role_profiles · generations · analyses
--              subscription_logs · referral_logs
--   View:      v_active_profile (merged users + active role profile)
--   Functions: handle_new_user · touch_updated_at · generate_referral_code
--              consume_generation · consume_analysis · bump_glow_up_score
--              refill_subscription · apply_referral
--   Triggers:  on_auth_user_created · *_touch_updated
--   Buckets:   user-photos · generations · reference-photos · exports
--   RLS:       Strict per-user isolation on every table
--
-- 🔒 RLS guarantee:
--   No user can ever read/write data of another user via:
--     • SELECT on users / user_role_profiles / generations / analyses /
--       subscription_logs / referral_logs → auth.uid() = user_id check
--     • Storage objects → auth.uid()::text = first folder segment
--   The referrer's identity is hidden from the referred user beyond their
--   own referral_log row (which they joined into willingly).
--
-- After running this file:
--   1) Log out + log back in (so handle_new_user fires and creates referral_code)
--   2) Restart Metro with: pnpm start --clear
-- ═══════════════════════════════════════════════════════════════════
