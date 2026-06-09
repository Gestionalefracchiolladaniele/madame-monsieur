-- ═══════════════════════════════════════════════════════════════════
-- Patch: aggiunge colonna date_of_birth a public.users
-- Eseguire UNA VOLTA nel Supabase SQL Editor
-- ═══════════════════════════════════════════════════════════════════

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS date_of_birth DATE;
