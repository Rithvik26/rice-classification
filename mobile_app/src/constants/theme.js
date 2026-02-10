// Agriculture-themed green/earth-tone color palette
export const COLORS = {
  // Primary greens
  primary: '#2D5016',
  primaryLight: '#4A7C2E',
  primarySoft: '#E8F5E1',

  // Earth tones
  earth: '#8B6914',
  earthLight: '#C4A35A',
  earthSoft: '#FFF8E7',

  // Neutrals
  white: '#FFFFFF',
  background: '#F5F7F2',
  card: '#FFFFFF',
  border: '#E0E4DC',
  textPrimary: '#1A2E0A',
  textSecondary: '#5A6B4D',
  textMuted: '#8A9880',

  // Accents
  success: '#2E7D32',
  warning: '#F9A825',
  error: '#C62828',

  // Quality badge colors
  excellent: '#2E7D32',
  good: '#F9A825',
  fair: '#E65100',
};

export const FONTS = {
  title: { fontSize: 28, fontWeight: '700', color: COLORS.textPrimary },
  subtitle: { fontSize: 18, fontWeight: '600', color: COLORS.textSecondary },
  body: { fontSize: 16, fontWeight: '400', color: COLORS.textPrimary },
  caption: { fontSize: 13, fontWeight: '400', color: COLORS.textMuted },
  label: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary },
};

export const SHADOWS = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  button: {
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
};

// Class labels matching model output order
export const CLASS_NAMES = ['Bacterial Leaf Blight', 'Brown Spot', 'Healthy Rice Leaf', 'Leaf Blast', 'Leaf scald', 'Sheath Blight'];

// Disease information for each class
export const QUALITY_NOTES = {
  'Bacterial Leaf Blight': {
    origin: 'Xanthomonas oryzae pv. oryzae',
    characteristics: 'Water-soaked lesions turning yellow-white along leaf edges',
    bestFor: 'Use resistant varieties, avoid excess nitrogen',
    tip: 'Apply copper-based bactericides at early stages',
  },
  'Brown Spot': {
    origin: 'Bipolaris oryzae (Cochliobolus miyabeanus)',
    characteristics: 'Oval brown spots with gray centers on leaves',
    bestFor: 'Balanced fertilization, especially potassium',
    tip: 'Treat seeds with fungicide before sowing',
  },
  'Healthy Rice Leaf': {
    origin: 'No pathogen detected',
    characteristics: 'Uniform green color with no visible lesions',
    bestFor: 'Continue regular monitoring and management',
    tip: 'Maintain proper irrigation and nutrients',
  },
  'Leaf Blast': {
    origin: 'Magnaporthe oryzae (Pyricularia oryzae)',
    characteristics: 'Diamond-shaped lesions with gray-white centers',
    bestFor: 'Systemic fungicides (tricyclazole)',
    tip: 'Avoid excessive nitrogen, maintain spacing',
  },
  'Leaf scald': {
    origin: 'Microdochium oryzae',
    characteristics: 'Zonate lesions with banded pattern on leaf tips',
    bestFor: 'Resistant cultivars, balanced fertilization',
    tip: 'Apply foliar fungicides at first symptoms',
  },
  'Sheath Blight': {
    origin: 'Rhizoctonia solani',
    characteristics: 'Irregular greenish-gray lesions on leaf sheaths',
    bestFor: 'Reduce planting density, apply validamycin',
    tip: 'Avoid excess nitrogen, maintain field drainage',
  },
};
