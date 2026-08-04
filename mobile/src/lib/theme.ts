/**
 * LocalLore Design System
 * Premium editorial, vintage map-inspired aesthetic
 * Palette: parchment / cream / deep brown / muted gold
 */

export const COLORS = {
  // Backgrounds
  bg: "#F4ECD8",           // parchment - main background
  bgDark: "#EDE0C4",       // slightly darker parchment
  card: "#FAF6EE",         // very light cream - card background
  cardAlt: "#F0E8D4",      // alternate card (slightly warmer)
  surface: "#EDE4CE",      // surface / input background

  // Text
  textPrimary: "#1E1208",   // near-black dark brown
  textSecondary: "#5C3D1E", // medium warm brown
  textMuted: "#9B7B52",     // lighter muted brown
  textFaint: "#C4AA80",     // very light, faint text

  // Accent
  accentBrown: "#3D2010",   // deep brown - primary CTA
  accentGold: "#8B6F1E",    // muted antique gold
  accentGoldLight: "#C4A84A", // lighter gold
  copper: "#A0522D",        // sienna/copper accent
  warmTan: "#C4956A",       // warm tan (legacy compat)

  // Borders
  border: "#D4C4A0",        // warm tan border
  borderDark: "#B8A07A",    // darker border

  // Status
  success: "#4A7C59",       // muted sage green

  // Map pin color (deep brown/terracotta)
  pin: "#8B3A2A",

  // Overlays
  overlayDark: "rgba(30,18,8,0.6)",
  overlayLight: "rgba(244,236,216,0.85)",
} as const;

// Muted, warm-toned category colors (replaces bright category colors)
export const CATEGORY_COLORS_EDITORIAL: Record<string, string> = {
  fiction: "#4A6FA5",      // dusty slate blue
  nonfiction: "#4A7C59",   // sage green
  folklore: "#7B4F8A",     // dusty plum
  true_crime: "#8B3A3A",   // deep burgundy/terracotta
  history: "#8B6914",      // antique amber
  memoir: "#2E7B7B",       // teal patina
  local_legends: "#8B5E2A", // warm sienna
};

export const FONTS = {
  serif: "PlayfairDisplay_700Bold",
  serifRegular: "PlayfairDisplay_400Regular",
  serifItalic: "PlayfairDisplay_400Regular_Italic",
  // System sans-serif used for body text (SF Pro on iOS)
} as const;

export const RADII = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 100,
} as const;

export const SHADOWS = {
  card: {
    shadowColor: "#1E1208",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  cardMd: {
    shadowColor: "#1E1208",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 5,
  },
  button: {
    shadowColor: "#3D2010",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
} as const;
