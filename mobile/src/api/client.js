const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || '';

/**
 * Strips Arabic tashkeel (diacritics) for diacritic-insensitive search (FR-APP-41).
 */
export function normalizeSearchText(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .trim();
}

export async function apiGet(path) {
  if (!API_BASE_URL || API_BASE_URL.includes('example.org')) {
    return null;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`API error ${response.status} on ${path}`);
  }

  return response.json();
}
