export type GenderRole = 'madame' | 'monsieur';
export type SubscriptionTier = 'free' | 'starter' | 'pro' | 'vip';

/**
 * Merged user shape coming from v_active_profile (account + role-specific profile).
 * The store will load this view and expose it as `user`.
 */
export interface User {
  id: string;
  email: string;
  active_role: GenderRole | null;
  subscription_tier: SubscriptionTier;
  generations_remaining: number;
  analyses_remaining: number;

  // Referral system (account-level)
  referral_code: string | null; // 6-digit unique code
  referral_total: number; // total uses received (never decreases)
  referral_available: number; // unused bonus credits earned via referrals

  // Role-specific (from user_role_profiles WHERE role = active_role)
  name: string | null;
  avatar_url: string | null;
  date_of_birth: string | null;
  onboarding_interests: string[];
  onboarding_style: string | null;
  onboarding_goal: string | null;
  glow_up_score: number;
  role_completed: boolean;

  created_at: string;
}

export interface ReferralLog {
  id: string;
  referrer_user_id: string; // owner of the code
  referred_user_id: string; // person who used the code
  code: string;
  created_at: string;
}

export interface UserRoleProfile {
  user_id: string;
  role: GenderRole;
  name: string | null;
  avatar_url: string | null;
  date_of_birth: string | null;
  onboarding_interests: string[];
  onboarding_style: string | null;
  onboarding_goal: string | null;
  glow_up_score: number;
  role_completed: boolean;
}

export interface Generation {
  id: string;
  user_id: string;
  role: GenderRole;
  category: string;
  subcategory: string | null;
  original_photo: string | null;
  reference_photos: string[];
  prompt: string;
  generated_photo: string | null;
  profile_match_score: number | null;
  is_favorite: boolean;
  created_at: string;
}

export interface Analysis {
  id: string;
  user_id: string;
  role: GenderRole;
  type: 'armocromia' | 'glow_up' | 'body_type' | 'skincare';
  result: Record<string, unknown>;
  created_at: string;
}

export interface GlowUpScore {
  score: number;
  updated_at: string;
}

export interface SubscriptionLog {
  user_id: string;
  tier: SubscriptionTier;
  renewal_date: string;
  generations_allocated: number;
  analyses_allocated: number;
}

export type MacroCategory = 'hair_face' | 'makeup_skin' | 'style_outfit' | 'body_art';

export interface SubCategory {
  id: string;
  label: string;
  onlyRole?: 'madame' | 'monsieur';
}

export interface MacroCategoryDef {
  id: MacroCategory;
  label: string;
  sub: SubCategory[];
}

export const MACRO_CATEGORIES: MacroCategoryDef[] = [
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
];

// Legacy flat list for backward compat
export interface Category {
  macro: MacroCategory;
  macroLabel: string;
  id: string;
  label: string;
}

export const CATEGORIES: Category[] = MACRO_CATEGORIES.flatMap((m) =>
  m.sub.map((s) => ({ macro: m.id, macroLabel: m.label, id: s.id, label: s.label })),
);
