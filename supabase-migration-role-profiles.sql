-- ═══════════════════════════════════════════════════════════════════
-- Madame & Monsieur — Migration: per-role profiles
-- ═══════════════════════════════════════════════════════════════════
-- Crea una tabella user_role_profiles così ogni utente può avere due
-- profili indipendenti (Madame e Monsieur) sotto lo stesso account.
--
-- Account-level (resta in users):
--   email, subscription_tier, generations_remaining, analyses_remaining,
--   active_role, role_completed, language, notifications, revenuecat_id.
--
-- Per-role (va in user_role_profiles):
--   name, avatar_url, date_of_birth, glow_up_score, onboarding_*.
--
-- Eseguire UNA VOLTA nel Supabase SQL Editor. Idempotente: rieseguibile.
-- ═══════════════════════════════════════════════════════════════════

-- ───────────────────────────────────────────────────────────────────
-- 0. Pre-flight: assicurati che date_of_birth esista su users (legacy)
-- ───────────────────────────────────────────────────────────────────
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS date_of_birth DATE;

-- ───────────────────────────────────────────────────────────────────
-- 1. Tabella user_role_profiles
-- ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.user_role_profiles (
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('madame', 'monsieur')),

  -- Identity
  name TEXT,
  avatar_url TEXT,
  date_of_birth DATE,

  -- Onboarding per-role
  onboarding_interests TEXT[] DEFAULT '{}',
  onboarding_style TEXT,
  onboarding_goal TEXT,

  -- Engagement per-role
  glow_up_score INT DEFAULT 0 CHECK (glow_up_score BETWEEN 0 AND 100),

  -- Completion flag (true quando l'onboarding di QUESTO ruolo è completato)
  role_completed BOOLEAN DEFAULT FALSE,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  PRIMARY KEY (user_id, role)
);

CREATE INDEX IF NOT EXISTS idx_urp_user ON public.user_role_profiles(user_id);

-- ───────────────────────────────────────────────────────────────────
-- 2. Migrazione dati: copia da users → user_role_profiles
--    Solo se l'utente ha gender_role settato (cioè ha già fatto onboarding).
-- ───────────────────────────────────────────────────────────────────
INSERT INTO public.user_role_profiles (
  user_id, role, name, avatar_url, date_of_birth,
  onboarding_interests, onboarding_style, onboarding_goal,
  glow_up_score, role_completed
)
SELECT
  id,
  COALESCE(gender_role, 'madame'),
  name,
  avatar_url,
  date_of_birth,
  COALESCE(onboarding_interests, '{}'),
  onboarding_style,
  onboarding_goal,
  COALESCE(glow_up_score, 0),
  COALESCE(role_completed, FALSE)
FROM public.users
WHERE gender_role IS NOT NULL
ON CONFLICT (user_id, role) DO NOTHING;

-- ───────────────────────────────────────────────────────────────────
-- 3. RLS su user_role_profiles
-- ───────────────────────────────────────────────────────────────────
ALTER TABLE public.user_role_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own role profiles" ON public.user_role_profiles;
CREATE POLICY "Users manage own role profiles" ON public.user_role_profiles FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ───────────────────────────────────────────────────────────────────
-- 4. Trigger updated_at
-- ───────────────────────────────────────────────────────────────────
DROP TRIGGER IF EXISTS urp_touch_updated ON public.user_role_profiles;
CREATE TRIGGER urp_touch_updated BEFORE UPDATE ON public.user_role_profiles
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ───────────────────────────────────────────────────────────────────
-- 5. Aggiorna handle_new_user: NON crea più la riga profilo qui
--    (verrà creata dall'app al primo onboarding di ciascun ruolo).
--    Manteniamo solo la creazione della riga users base.
-- ───────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, email)
  VALUES (NEW.id, NEW.email)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- ───────────────────────────────────────────────────────────────────
-- 6. Aggiorna bump_glow_up_score: ora opera sul profilo del ruolo attivo
-- ───────────────────────────────────────────────────────────────────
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
  IF v_role IS NULL THEN
    v_role := 'madame';
  END IF;

  UPDATE public.user_role_profiles
  SET glow_up_score = LEAST(100, GREATEST(0, glow_up_score + p_delta))
  WHERE user_id = p_user_id AND role = v_role
  RETURNING glow_up_score INTO v_new_score;

  RETURN COALESCE(v_new_score, 0);
END;
$$;

-- ───────────────────────────────────────────────────────────────────
-- 7. View comoda: profilo "merged" del ruolo attivo
--    L'app può fare SELECT * FROM v_active_profile WHERE user_id = ?
--    per ottenere account + profilo del ruolo attivo in una sola query.
-- ───────────────────────────────────────────────────────────────────
CREATE OR REPLACE VIEW public.v_active_profile AS
SELECT
  u.id                                  AS user_id,
  u.email                               AS email,
  u.active_role                         AS active_role,
  u.subscription_tier                   AS subscription_tier,
  u.generations_remaining               AS generations_remaining,
  u.analyses_remaining                  AS analyses_remaining,
  u.subscription_renewal_date           AS subscription_renewal_date,
  u.language                            AS language,
  u.notifications_enabled               AS notifications_enabled,
  u.revenuecat_id                       AS revenuecat_id,
  p.name                                AS name,
  p.avatar_url                          AS avatar_url,
  p.date_of_birth                       AS date_of_birth,
  p.onboarding_interests                AS onboarding_interests,
  p.onboarding_style                    AS onboarding_style,
  p.onboarding_goal                     AS onboarding_goal,
  p.glow_up_score                       AS glow_up_score,
  p.role_completed                      AS role_completed,
  u.created_at                          AS created_at,
  GREATEST(u.updated_at, COALESCE(p.updated_at, u.updated_at)) AS updated_at
FROM public.users u
LEFT JOIN public.user_role_profiles p
  ON p.user_id = u.id AND p.role = COALESCE(u.active_role, 'madame');

-- View view-side RLS: ereditata da users + user_role_profiles.
GRANT SELECT ON public.v_active_profile TO authenticated;

-- ───────────────────────────────────────────────────────────────────
-- 8. DROP delle colonne migrate da users (cleanup)
--    NB: lasciamo `active_role` e `role_completed` su users perché
--    sono usate da policy/altri pezzi. `role_completed` su users
--    diventa "almeno un ruolo è stato onboarded" (account-level flag).
-- ───────────────────────────────────────────────────────────────────
ALTER TABLE public.users
  DROP COLUMN IF EXISTS name,
  DROP COLUMN IF EXISTS avatar_url,
  DROP COLUMN IF EXISTS date_of_birth,
  DROP COLUMN IF EXISTS onboarding_interests,
  DROP COLUMN IF EXISTS onboarding_style,
  DROP COLUMN IF EXISTS onboarding_goal,
  DROP COLUMN IF EXISTS glow_up_score,
  DROP COLUMN IF EXISTS gender_role,
  DROP COLUMN IF EXISTS user_photo,
  DROP COLUMN IF EXISTS body_photo;

-- ═══════════════════════════════════════════════════════════════════
-- ✅ Migration completata.
--
-- Cosa cambia per l'app (TS):
--   • L'oggetto User esposto da auth-store rappresenta la VIEW v_active_profile
--     (campi account + profilo del ruolo attivo "appiattiti").
--   • hydrateAuth dovrà fare: SELECT * FROM v_active_profile WHERE user_id = ?.
--   • updateUser deve smistare: campi account → UPDATE users, campi profilo
--     → UPDATE user_role_profiles WHERE role = active_role.
--   • L'onboarding va a inserire/aggiornare la riga user_role_profiles
--     del ruolo scelto (NON più tutto in users).
--   • Switch ruolo: UPDATE users SET active_role = ... ; poi rileggi la view.
--   • Se l'utente switcha verso un ruolo che NON ha mai onboardato, la JOIN
--     restituirà NULL su name/avatar/... → l'app naviga a /onboarding?fromRoleSwitch=1.
-- ═══════════════════════════════════════════════════════════════════
