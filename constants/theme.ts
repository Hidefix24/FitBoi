import { Platform } from 'react-native';

// ─── Design system ──────────────────────────────────────────────────────────
// Dark, precise, ranked-sport feel. Ink-plum field, one mauve voice,
// warm signal colors only for earned states. Inter everywhere.
export const FORGE = {
  // Backgrounds
  bg:       '#0E0A18',
  bg2:      '#1A1625',
  bg3:      '#262132',
  bg4:      '#332D40',
  nav:      '#0E0A18',

  // Brand voice (mauve)
  lime:     '#AC8BEF',
  limeDim:  'rgba(172,139,239,0.12)',
  limeTint: '#CDB4F9',

  // Action accent (same family)
  accent:    '#AC8BEF', // textes, icônes et traits : le mauve de la marque y serait illisible
  accentDim: 'rgba(172,139,239,0.14)',
  accentTint:'#CDB4F9',
  accentFill:'#562D96', // mauve de la marque, pour les aplats
  onAccentFill: '#FFFFFF',
  onAccent:  '#061019', // texte et icônes posés sur un aplat clair (danger, ambre…)

  // Data / highlights
  cyan:     '#5BE1FF',
  cyanDim:  'rgba(91,225,255,0.12)',
  pink:     '#FF6FB1',
  pinkDim:  'rgba(255,111,177,0.12)',

  // Semantic
  amber:     '#FFC53D',
  amberDim:  'rgba(255,197,61,0.14)',
  orange:    '#FF7A1A',
  orangeDim: 'rgba(255,122,26,0.14)',
  success:   '#3DDC97',
  successDim:'rgba(61,220,151,0.13)',
  danger:    '#FF5C6C',
  dangerDim: 'rgba(255,92,108,0.12)',

  // Text
  text1: '#FDFBFF',
  text2: '#C2BDCD',
  text3: '#AAA4BA',

  // Borders
  border:  'rgba(255,255,255,0.06)',
  border2: 'rgba(255,255,255,0.11)',
} as const;

// Kept for compatibility: the app is dark-only now.
export const FORGE_LIGHT = FORGE;

export const Colors = {
  light: {
    text: FORGE.text1, background: FORGE.bg, tint: FORGE.accent,
    icon: FORGE.text3, tabIconDefault: FORGE.text3, tabIconSelected: FORGE.accent,
  },
  dark: {
    text: FORGE.text1, background: FORGE.bg, tint: FORGE.accent,
    icon: FORGE.text3, tabIconDefault: FORGE.text3, tabIconSelected: FORGE.accent,
  },
};

// ─── Type ─────────────────────────────────────────────────────────────────
export const Font = {
  regular:   'Inter_400Regular',
  medium:    'Inter_500Medium',
  semibold:  'Inter_600SemiBold',
  bold:      'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
  black:     'Inter_900Black',
} as const;

// Compatibility with screens written before the Inter switch.
export const BarlowFonts = {
  bold:  Font.bold,
  xbold: Font.extrabold,
  black: Font.black,
} as const;

export const Type = {
  screenTitle: { fontFamily: Font.extrabold, fontSize: 24, lineHeight: 31, letterSpacing: -0.5, color: FORGE.accent },
  hero:     { fontFamily: Font.black,     fontSize: 46, letterSpacing: -2.2, lineHeight: 48, color: FORGE.text1 },
  display:  { fontFamily: Font.black,     fontSize: 32, letterSpacing: -1.2, lineHeight: 34, color: FORGE.text1 },
  title:    { fontFamily: Font.extrabold, fontSize: 22, letterSpacing: -0.6, lineHeight: 27, color: FORGE.text1 },
  headline: { fontFamily: Font.bold,      fontSize: 17, letterSpacing: -0.3, lineHeight: 22, color: FORGE.text1 },
  body:     { fontFamily: Font.medium,    fontSize: 14, letterSpacing: -0.1, lineHeight: 20, color: FORGE.text2 },
  caption:  { fontFamily: Font.medium,    fontSize: 12, letterSpacing: 0,    lineHeight: 16, color: FORGE.text3 },
  label:    { fontFamily: Font.semibold,  fontSize: 12, letterSpacing: 0,    lineHeight: 16, color: FORGE.text2 },
  number:   { fontFamily: Font.black,     fontSize: 28, letterSpacing: -1,   lineHeight: 30, color: FORGE.text1, fontVariant: ['tabular-nums' as const] },
  micro:    { fontFamily: Font.semibold,  fontSize: 11, letterSpacing: 0.2,  lineHeight: 14, color: FORGE.text3 },
} as const;

export const DISPLAY = {
  fontFamily: Font.black,
  letterSpacing: -1.2,
  textTransform: 'none' as const,
};

// ─── Geometry ────────────────────────────────────────────────────────────
export const Radius = { xs: 6, sm: 10, md: 14, lg: 20, xl: 26, pill: 999 } as const;
export const Space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;

export const Fonts = Platform.select({
  ios: { sans: 'system-ui', serif: 'ui-serif', rounded: 'ui-rounded', mono: 'ui-monospace' },
  default: { sans: 'normal', serif: 'serif', rounded: 'normal', mono: 'monospace' },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
