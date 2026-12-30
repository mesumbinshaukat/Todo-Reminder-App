// Remindo design tokens — OLED dark + claymorphism.
// True-black canvas, warm off-white type, terracotta clay accent.
// Clay surfaces: slightly lifted fill, hairline top-light, soft deep shadow.

export const colors = {
  // surfaces (bottom -> top)
  bg: '#000000',
  bgRaised: '#0B0B0D',
  surface: '#151517',
  surfaceHigh: '#1D1D21',
  surfacePressed: '#232328',

  // lines & text
  border: 'rgba(255,255,255,0.07)',
  borderStrong: 'rgba(255,255,255,0.12)',
  text: '#F4EFE9',
  textDim: '#8E8880',
  textFaint: '#5C574F',

  // clay accent ramp
  accent: '#F08A5D',
  accentDeep: '#C9603A',
  accentSoft: 'rgba(240,138,93,0.14)',
  accentGhost: 'rgba(240,138,93,0.08)',

  // semantic
  danger: '#E5645C',
  dangerSoft: 'rgba(229,100,92,0.12)',
  success: '#6FCF97',

  // priority
  priorityLow: '#8E8880',
  priorityMedium: '#F0B429',
  priorityHigh: '#E5645C',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;

// Clay card recipe: lifted fill + top-light hairline + soft shadow.
// On OLED black, shadows do the depth work; the top highlight sells the "clay".
export const clayCard = {
  backgroundColor: colors.surface,
  borderRadius: radii.lg,
  borderWidth: 1,
  borderColor: colors.border,
  borderTopColor: 'rgba(255,255,255,0.10)',
  shadowColor: '#000000',
  shadowOpacity: 0.55,
  shadowRadius: 18,
  shadowOffset: { width: 0, height: 10 },
  elevation: 6,
} as const;

export const clayButton = {
  backgroundColor: colors.accent,
  borderRadius: radii.pill,
  shadowColor: colors.accentDeep,
  shadowOpacity: 0.45,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 5,
} as const;

export const clayChip = {
  borderRadius: radii.pill,
  borderWidth: 1,
  borderColor: colors.border,
  backgroundColor: colors.surfaceHigh,
} as const;

export const fonts = {
  regular: 'Nunito_400Regular',
  medium: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  extrabold: 'Nunito_800ExtraBold',
} as const;
