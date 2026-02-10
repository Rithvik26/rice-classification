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
export const CLASS_NAMES = ['Arborio', 'Basmati', 'Ipsala', 'Jasmine', 'Karacadag'];

// Quality notes for each rice variety
export const QUALITY_NOTES = {
  Arborio: {
    origin: 'Italy (Po Valley)',
    characteristics: 'Short, plump grain with high starch content',
    bestFor: 'Risotto, rice pudding',
    tip: 'Do not rinse — starch creates creamy texture',
  },
  Basmati: {
    origin: 'India & Pakistan (Himalayan foothills)',
    characteristics: 'Extra-long, slender grain with distinctive aroma',
    bestFor: 'Biryani, pilaf, curries',
    tip: 'Soak 30 min before cooking for elongation',
  },
  Ipsala: {
    origin: 'Turkey (Thrace region)',
    characteristics: 'Medium grain, slightly sticky when cooked',
    bestFor: 'Turkish rice dishes, stuffed vegetables',
    tip: 'Toast in butter before adding water',
  },
  Jasmine: {
    origin: 'Thailand (Central Plains)',
    characteristics: 'Long grain with floral, popcorn-like aroma',
    bestFor: 'Thai cuisine, stir-fries, coconut rice',
    tip: 'Use slightly less water than other varieties',
  },
  Karacadag: {
    origin: 'Turkey (Southeastern Anatolia)',
    characteristics: 'Short grain, nutty flavor, firm texture',
    bestFor: 'Traditional Turkish pilaf, stuffed dishes',
    tip: 'Wash thoroughly and soak before cooking',
  },
};
