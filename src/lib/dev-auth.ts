import type { User } from '@/types';

export const DEV_MODE = process.env.EXPO_PUBLIC_APP_ENV === 'development';

export const MOCK_USER: User = {
  id: 'dev-user-123',
  email: 'test@madame-monsieur.app',
  name: 'Test User',
  avatar_url: null,
  date_of_birth: null,
  active_role: 'madame',
  role_completed: true,
  subscription_tier: 'pro',
  generations_remaining: 50,
  analyses_remaining: 10,
  referral_code: '123456',
  referral_total: 0,
  referral_available: 0,
  glow_up_score: 85,
  onboarding_interests: ['Hair', 'Makeup', 'Outfit'],
  onboarding_style: 'Bold & Statement',
  onboarding_goal: 'Find my personal style',
  created_at: new Date().toISOString(),
};

export const MOCK_USER_ONBOARDING: User = {
  ...MOCK_USER,
  role_completed: false,
  active_role: 'madame',
};
