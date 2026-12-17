export const PALETTE = {
  light: {
    background: '#FBF7EC',
    surface: '#FFFFFF',
    surfaceCream: '#F5EEDB',
    surfaceAlt: '#E8F3EF',
    heroBg: '#0B5D4B',
    heroAccent: '#C9A227',
    primary: '#0B5D4B',
    primaryLight: '#137A63',
    gold: '#C9A227',
    accent: '#C9A227',
    text: '#222222',
    textSecondary: '#545E5A',
    border: '#E2DCC8',
    reminderBg: '#FFF6D8',
    reminderBorder: '#C9A227',
    danger: '#B91C1C',
    shadow: '#0B5D4B',
  },
  dark: {
    background: '#06130F',
    surface: '#0C211B',
    surfaceCream: '#132B23',
    surfaceAlt: '#0F2E24',
    heroBg: '#0A2921',
    heroAccent: '#DFB93B',
    primary: '#1A9477',
    primaryLight: '#28B493',
    gold: '#DFB93B',
    accent: '#DFB93B',
    text: '#F7F2E4',
    textSecondary: '#9FB8AF',
    border: '#19382E',
    reminderBg: '#1D2514',
    reminderBorder: '#DFB93B',
    danger: '#EF4444',
    shadow: '#000000',
  },
};

export const CATEGORY_ACCENTS = {
  '11111111-1111-1111-1111-111111111101': '#0B5D4B',
  '11111111-1111-1111-1111-111111111102': '#176B58',
  '11111111-1111-1111-1111-111111111103': '#0F766E',
  '11111111-1111-1111-1111-111111111104': '#8B6914',
  '11111111-1111-1111-1111-111111111105': '#9B5DE5',
  '11111111-1111-1111-1111-111111111106': '#B5841A',
  '11111111-1111-1111-1111-111111111107': '#0E7490',
  '11111111-1111-1111-1111-111111111108': '#3B5998',
  '11111111-1111-1111-1111-111111111109': '#15803D',
};

export function getThemeColors(scheme) {
  return scheme === 'dark' ? PALETTE.dark : PALETTE.light;
}
