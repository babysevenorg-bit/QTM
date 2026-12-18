export const colors = {
  bg: '#0B0F14',
  surface: '#121820',
  surface2: '#18212B',
  border: '#1E2A36',
  text: '#E6EDF3',
  muted: '#7D8B99',
  accent: '#22D3EE',
  accentDim: '#0E7490',
  up: '#34D399',
  upDim: '#064E3B',
  down: '#F87171',
  downDim: '#7F1D1D',
  push: '#FBBF24',
  pushDim: '#78350F',
} as const;

export const radius = { sm: 8, md: 14, lg: 22, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const numeric = { fontVariant: ['tabular-nums'] } as const;

export const shadow = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 8,
  },
} as const;
