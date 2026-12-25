export const FONT_STYLES = [
  { id: 'manuscript', label: 'Classic Manuscript', subtitle: 'Amiri Serif + Ethiopic' },
  { id: 'modern', label: 'Modern Clean', subtitle: 'Jakarta Sans + Ethiopic' },
  { id: 'readable', label: 'Bold Clarity', subtitle: 'High-contrast Reading' },
];

export function hasArabicScript(text = '') {
  return /[\u0600-\u06FF]/.test(String(text));
}

export function hasEthiopicScript(text = '') {
  return /[\u1200-\u137F]/.test(String(text));
}

/**
 * Returns the optimal bundled fontFamily for the current fontStyle, role, and text script.
 */
export function getFontFamily(fontStyle = 'manuscript', role = 'body', sampleText = '') {
  const isArabic = hasArabicScript(sampleText);
  const isEthiopic = hasEthiopicScript(sampleText);

  if (role === 'arabic' || (isArabic && !isEthiopic)) {
    return role === 'heading' || fontStyle === 'readable' ? 'Amiri_700Bold' : 'Amiri_400Regular';
  }

  if (isEthiopic) {
    if (role === 'heading') return 'NotoSansEthiopic_700Bold';
    if (fontStyle === 'readable' || role === 'semibold') return 'NotoSansEthiopic_600SemiBold';
    return 'NotoSansEthiopic_400Regular';
  }

  if (fontStyle === 'manuscript' && (role === 'heading' || role === 'quote')) {
    return role === 'quote' ? 'Amiri_400Regular_Italic' : 'Amiri_700Bold';
  }

  if (role === 'extrabold') return 'PlusJakartaSans_800ExtraBold';
  if (role === 'heading') return 'PlusJakartaSans_700Bold';
  if (role === 'semibold' || fontStyle === 'readable') return 'PlusJakartaSans_600SemiBold';
  return 'PlusJakartaSans_400Regular';
}

/**
 * Computes comfortable line height across Latin, Ethiopic, and Arabic scripts.
 */
export function getLineHeight(fontSize, sampleText = '', multiplier = 1.55) {
  if (hasArabicScript(sampleText)) return Math.round(fontSize * Math.max(1.75, multiplier + 0.15));
  if (hasEthiopicScript(sampleText)) return Math.round(fontSize * Math.max(1.55, multiplier));
  return Math.round(fontSize * multiplier);
}
