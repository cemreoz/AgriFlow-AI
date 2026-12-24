export const colors = {
  primary: '#167C78',
  primaryLight: '#1A9691',
  background: '#F5F7F5',
  textMain: '#24312D',
  textSecondary: '#718078',
  warning: '#F59E0B',
  critical: '#DC2626',
  card: '#FFFFFF',
  success: '#16A34A',
  border: 'rgba(36, 49, 45, 0.08)',
  tabInactive: '#9CA89F',
} as const

export const shadows = {
  card: {
    shadowColor: '#24312D',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
}

export const spacing = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 20,
  xl: 24,
} as const

export const radius = {
  sm: 10,
  md: 14,
  lg: 18,
} as const