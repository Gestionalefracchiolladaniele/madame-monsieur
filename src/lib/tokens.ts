export const T = {
  bg: '#0D0A1E',
  surface: '#13112C',
  glass: 'rgba(255,255,255,0.07)',
  gold: '#EAC84A',
  goldGlow: 'rgba(234,200,74,0.45)',
  goldBorder: 'rgba(234,200,74,0.68)',
  goldTint: 'rgba(234,200,74,0.16)',
  textPrimary: '#F2ECFF',
  textSecondary: '#9B8FC8',

  madame: {
    accent: '#E84DD8',
    accent2: '#A96CF5',
    gradient: ['#E84DD8', '#A96CF5'] as [string, string],
    glow: 'rgba(232,77,216,0.22)',
    glowStrong: 'rgba(232,77,216,0.55)',
    rgb: '232,77,216',
    bg: '#0E0820',
  },
  monsieur: {
    accent: '#22C1F5',
    accent2: '#3D7AEE',
    gradient: ['#22C1F5', '#3D7AEE'] as [string, string],
    glow: 'rgba(34,193,245,0.22)',
    glowStrong: 'rgba(34,193,245,0.55)',
    rgb: '34,193,245',
    bg: '#080D1E',
  },
} as const;

export type GenderRole = 'madame' | 'monsieur';

export function roleTokens(role: GenderRole) {
  return T[role];
}

export function roleBg(role: GenderRole) {
  const rgb = T[role].rgb;
  const isM = role === 'madame';
  return {
    backgroundColor: T[role].bg,
    // Approximate radial bg via overlay components
  };
}
