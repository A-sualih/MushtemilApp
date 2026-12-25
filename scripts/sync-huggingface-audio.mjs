#!/usr/bin/env node
/**
 * Syncs audio & PDF files from a public Hugging Face Dataset (or Model) repo
 * into mobile/src/api/importedCatalog.json and supabase/seed_abunibras.sql.
 *
 * - Follows Hugging Face Link pagination (handles 2,433 - 10,000+ files cleanly)
 * - Matches existing lessons by exact audio_url / audio_file_rel FIRST (zero duplicates!)
 * - Parses both Western (0-9) and Arabic-Indic (٠-٩) part numbers
 * - Maps extra uploaded Abunibras Kitabs (النصح السديد, منظومة الحائية, هذه دعوتنا وعقيدتنا, etc.)
 *   into their exact series & categories with real live Hugging Face URLs and sizes!
 *
 * Usage:
 *   node scripts/sync-huggingface-audio.mjs https://huggingface.co/datasets/<owner>/<repo>
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const [, , hfUrl] = process.argv;

if (!hfUrl) {
  console.error(
    'Usage: node scripts/sync-huggingface-audio.mjs https://huggingface.co/datasets/<owner>/<repo>'
  );
  process.exit(1);
}

const parsed = hfUrl
  .trim()
  .replace(/\/+$/, '')
  .match(/huggingface\.co\/(datasets\/)?([^/]+)\/([^/]+)/i);
if (!parsed) {
  console.error(
    'Invalid Hugging Face URL. Expected: https://huggingface.co/datasets/<owner>/<repo>'
  );
  process.exit(1);
}

const isDataset = Boolean(parsed[1]);
const owner = parsed[2];
const repo = parsed[3];
const kind = isDataset ? 'datasets' : 'models';
const initialApiUrl = `https://huggingface.co/api/${kind}/${owner}/${repo}/tree/main?recursive=true&limit=1000`;
const resolvePrefix = isDataset
  ? `https://huggingface.co/datasets/${owner}/${repo}/resolve/main`
  : `https://huggingface.co/${owner}/${repo}/resolve/main`;

const AUDIO_EXT_RE = /\.(mp3|m4a|aac|ogg|opus|wav|flac|amr)$/i;
const PDF_EXT_RE = /\.pdf$/i;

function getNextLink(linkHeader) {
  if (!linkHeader) return null;
  for (const part of linkHeader.split(',')) {
    const match = part.match(/<([^>]+)>\s*;\s*rel="next"/i);
    if (match) return match[1];
  }
  return null;
}

async function fetchWithRetry(url, attempts = 3) {
  let lastErr = null;
  for (let i = 1; i <= attempts; i++) {
    try {
      const res = await fetch(url);
      if (!res.ok) {
        if (res.status >= 500 || res.status === 429) {
          throw new Error(`HTTP ${res.status} (retryable)`);
        }
        throw new Error(`HTTP ${res.status}. Make sure the repo is public.`);
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (i < attempts) {
        const waitMs = 600 * i;
        console.warn(`  Retry ${i}/${attempts - 1} for ${url} after ${waitMs}ms (${err.message})`);
        await new Promise((r) => setTimeout(r, waitMs));
      }
    }
  }
  throw lastErr;
}

async function fetchAllRepoEntries(startUrl) {
  const allEntries = [];
  const seenUrls = new Set();
  let nextUrl = startUrl;
  let page = 1;

  while (nextUrl && !seenUrls.has(nextUrl)) {
    seenUrls.add(nextUrl);
    console.log(`Fetching page ${page}: ${nextUrl}`);
    const res = await fetchWithRetry(nextUrl);
    const data = await res.json();
    if (Array.isArray(data)) {
      allEntries.push(...data);
      console.log(`  Page ${page}: ${data.length} entries (total so far: ${allEntries.length})`);
    }
    nextUrl = getNextLink(res.headers.get('link'));
    page++;
  }

  return allEntries;
}

function stableUuid(seed) {
  const hex = crypto.createHash('md5').update(seed).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function toWesternDigits(s = '') {
  return String(s).replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

function norm(s = '') {
  return toWesternDigits(decodeURIComponent(String(s)))
    .toLowerCase()
    .replace(/\u0640/g, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractPart(filePath) {
  const base = toWesternDigits(path.basename(filePath, path.extname(filePath)));
  const tagged = base.match(/(?:part|ክፍል|درس|ቁ|p|ep|track)\s*[-_=#:\s]*(\d{1,4})\b/i);
  if (tagged) return Number(tagged[1]);
  const leading = base.match(/^(\d{1,4})\b/);
  if (leading) return Number(leading[1]);
  const nums = base.match(/\d{1,4}/g);
  return nums ? Number(nums[nums.length - 1]) : null;
}

function cleanDisplayTitle(filePath) {
  const base = path.basename(filePath, path.extname(filePath));
  return base
    .replace(/[=-]{2,}/g, ' ')
    .replace(/^[.,\s]+|[.,\s]+$/g, '')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

console.log(`Syncing Hugging Face ${kind} repo: ${owner}/${repo}`);
const entries = await fetchAllRepoEntries(initialApiUrl);
const audioFiles = entries
  .filter((e) => e.type === 'file' && AUDIO_EXT_RE.test(e.path))
  .sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true }));
const pdfFiles = entries
  .filter((e) => e.type === 'file' && PDF_EXT_RE.test(e.path))
  .sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true }));

console.log(
  `Found ${audioFiles.length} audio files and ${pdfFiles.length} PDF files on Hugging Face (${entries.length} total entries).`
);

const catalogPath = path.resolve('mobile/src/api/importedCatalog.json');
const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
catalog.series = Array.isArray(catalog.series) ? catalog.series : [];
catalog.lessons = Array.isArray(catalog.lessons) ? catalog.lessons : [];

// Helper to find or create a series by Amharic title
function findOrCreateSeries({ title_am, title_ar, category_id, description }) {
  let existing = catalog.series.find((s) => s.title_am === title_am);
  if (!existing) {
    existing = {
      id: stableUuid(`abunibras-series:${title_am}`),
      title_am,
      title_ar: title_ar || title_am,
      category_id,
      author: 'ሸይኽ አቡ ኒብራስ ሙስጦፋ',
      book_author: '',
      total_parts: 0,
      is_completed: true,
      description: description || 'Audio Kitab series from t.me/abdelahyimer',
    };
    catalog.series.push(existing);
  }
  return existing;
}

// Known extra series mapping rules (matched against filenames NOT already linked in catalog)
const EXTRA_SERIES_RULES = [
  {
    match: /النصح\s*السديد/i,
    title_am: 'አኑስሁ ሰዲድ',
    title_ar: 'النصح السديد',
    category_id: '11111111-1111-1111-1111-111111111102',
    category_name: 'Manhaj',
  },
  {
    match: /هذه[\s_]*دع?و?تنا|hazihi[\s_]*deawetuna/i,
    title_am: 'ሀዚሂ ደእወቱና ወአቂደቱና',
    title_ar: 'هذه دعوتنا وعقيدتنا',
    category_id: '11111111-1111-1111-1111-111111111101',
    category_name: 'Aqeedah',
  },
  {
    match: /الح[آا]ئية|أبي[\s_]*بكر[\s_]*بن[\s_]*أبي[\s_]*داود/i,
    title_am: 'መንዙመቱል ሓኢያ (شرح الحائية)',
    title_ar: 'منظومة الحائية لأبي بكر بن أبي داود',
    category_id: '11111111-1111-1111-1111-111111111101',
    category_name: 'Aqeedah',
  },
  {
    match: /الوادعي/i,
    title_am: null, // standalone biography audio
    title_ar: null,
    category_id: '11111111-1111-1111-1111-111111111102',
    category_name: 'Manhaj',
  },
];

// Build O(1) lookup indices prioritizing exact Hugging Face URL / relative path!
const lessonByUrl = new Map();
const lessonByRelPath = new Map();
const lessonById = new Map();
const lessonByNormTitle = new Map();

for (const l of catalog.lessons) {
  lessonById.set(l.id, l);
  if (l.audio_url) {
    lessonByUrl.set(l.audio_url, l);
  }
  if (l.audio_file_rel) {
    lessonByRelPath.set(l.audio_file_rel, l);
  }
  const tNorm = norm(l.title);
  if (tNorm && !lessonByNormTitle.has(tNorm)) {
    lessonByNormTitle.set(tNorm, l);
  }
}

let matchedCount = 0;
let addedCount = 0;
let totalBytes = 0;
const addedSummary = [];

for (const file of audioFiles) {
  const encodedPath = file.path.split('/').map(encodeURIComponent).join('/');
  const streamUrl = `${resolvePrefix}/${encodedPath}`;
  const sizeBytes = Number(file.size) || 0;
  totalBytes += sizeBytes;
  const sizeMb = sizeBytes ? Number((sizeBytes / (1024 * 1024)).toFixed(2)) : 0;
  const syntheticId = stableUuid(`hf:${file.path}`);

  // 1. Exact match by URL, relative path, or synthetic ID (zero duplicates!)
  let existing =
    lessonByUrl.get(streamUrl) ||
    lessonByRelPath.get(file.path) ||
    lessonById.get(syntheticId) ||
    null;

  // 2. Fallback: exact normalized filename title match (only for non-numeric filenames)
  if (!existing) {
    const baseNorm = norm(path.basename(file.path, path.extname(file.path)));
    if (baseNorm.length >= 6 && !/^\d+$/.test(baseNorm)) {
      existing = lessonByNormTitle.get(baseNorm) || null;
    }
  }

  if (existing) {
    existing.audio_url = streamUrl;
    existing.audio_file_rel = file.path;
    if (sizeMb > 0) existing.size_mb = sizeMb;
    matchedCount++;
    continue;
  }

  // New audio file on Hugging Face not yet in catalog -> classify into its exact series!
  const fileName = path.basename(file.path);
  const rule = EXTRA_SERIES_RULES.find((r) => r.match.test(fileName));
  const series =
    rule && rule.title_am
      ? findOrCreateSeries({
          title_am: rule.title_am,
          title_ar: rule.title_ar,
          category_id: rule.category_id,
        })
      : null;

  const part = extractPart(file.path);
  const title = cleanDisplayTitle(file.path);
  const categoryId = series?.category_id || rule?.category_id || '11111111-1111-1111-1111-111111111107';
  const categoryName = rule?.category_name || (series ? 'Series' : 'Muhadara & Nasiha');

  const newLesson = {
    id: syntheticId,
    telegram_post_id: null,
    telegram_url: `https://t.me/abdelahyimer`,
    series_id: series?.id || null,
    series_title: series?.title_am || null,
    category_id: categoryId,
    category_name: categoryName,
    part,
    title,
    full_text: title,
    speaker: 'ሸይኽ አቡ ኒብራስ ሙስጦፋ',
    book_author: series?.book_author || '',
    audio_url: streamUrl,
    audio_file_rel: file.path,
    duration_sec: 0,
    size_mb: sizeMb,
    published_at: new Date().toISOString(),
  };

  catalog.lessons.push(newLesson);
  lessonById.set(newLesson.id, newLesson);
  lessonByUrl.set(streamUrl, newLesson);
  lessonByRelPath.set(file.path, newLesson);
  addedCount++;
  addedSummary.push({ series: series?.title_am || 'Standalone', part, title, sizeMb });
}

// Store live PDF URLs metadata cleanly on catalog (without polluting lesson rows)
catalog.pdfs = pdfFiles.map((file) => {
  const encodedPath = file.path.split('/').map(encodeURIComponent).join('/');
  const sizeBytes = Number(file.size) || 0;
  return {
    id: stableUuid(`hf-pdf:${file.path}`),
    title: cleanDisplayTitle(file.path),
    file_rel: file.path,
    url: `${resolvePrefix}/${encodedPath}`,
    size_mb: sizeBytes ? Number((sizeBytes / (1024 * 1024)).toFixed(2)) : 0,
  };
});

catalog.hf_repo = {
  url: `https://huggingface.co/${isDataset ? 'datasets/' : ''}${owner}/${repo}`,
  synced_at: new Date().toISOString(),
  audio_count: audioFiles.length,
  pdf_count: pdfFiles.length,
  total_audio_gb: Number((totalBytes / (1024 * 1024 * 1024)).toFixed(2)),
};

// Recalculate series total_parts strictly from real lesson counts
const actualCountsBySeries = new Map();
for (const l of catalog.lessons) {
  if (l.series_id) {
    actualCountsBySeries.set(l.series_id, (actualCountsBySeries.get(l.series_id) || 0) + 1);
  }
}
for (const s of catalog.series) {
  const actual = actualCountsBySeries.get(s.id) || 0;
  if (actual > 0) {
    s.total_parts = actual;
  }
}

fs.writeFileSync(catalogPath, JSON.stringify(catalog), 'utf8');

const sqlEsc = (s = '') => String(s).replace(/'/g, "''");
const sqlLines = [
  '-- ============================================================================',
  `-- Synced Catalog with LIVE Hugging Face Audio (${owner}/${repo})`,
  `-- Total Series: ${catalog.series.length} | Total Lessons: ${catalog.lessons.length}`,
  `-- Live Audio Files: ${audioFiles.length} (${(totalBytes / (1024 * 1024 * 1024)).toFixed(2)} GB) | PDFs: ${pdfFiles.length}`,
  '-- ============================================================================',
  '',
];
for (const s of catalog.series) {
  sqlLines.push(
    `INSERT INTO public.series (id, title_am, title_ar, category_id, author, description, total_parts, is_completed) VALUES ('${s.id}', '${sqlEsc(s.title_am)}', '${sqlEsc(s.title_ar)}', '${s.category_id}', '${sqlEsc(s.author)}', '${sqlEsc(s.description || '')}', ${s.total_parts}, true) ON CONFLICT (id) DO UPDATE SET total_parts = EXCLUDED.total_parts;`
  );
}
sqlLines.push('');
for (const l of catalog.lessons) {
  const seriesVal = l.series_id ? `'${l.series_id}'` : 'NULL';
  const partVal = l.part !== null && l.part !== undefined ? l.part : 'NULL';
  const audioVal = l.audio_url || l.telegram_url || '';
  sqlLines.push(
    `INSERT INTO public.lessons (id, series_id, category_id, part, title, audio_url, duration_sec, size_mb, status, published_at) VALUES ('${l.id}', ${seriesVal}, '${l.category_id}', ${partVal}, '${sqlEsc(l.title)}', '${sqlEsc(audioVal)}', ${l.duration_sec || 0}, ${l.size_mb || 0}, 'published', '${l.published_at}') ON CONFLICT (id) DO UPDATE SET audio_url = EXCLUDED.audio_url, size_mb = EXCLUDED.size_mb;`
  );
}
fs.writeFileSync(path.resolve('supabase/seed_abunibras.sql'), sqlLines.join('\n') + '\n', 'utf8');

const totalGb = (totalBytes / (1024 * 1024 * 1024)).toFixed(2);
const catalogMb = (fs.statSync(catalogPath).size / (1024 * 1024)).toFixed(2);
console.log(
  `\nSynced LIVE Hugging Face data: ${matchedCount} updated, ${addedCount} newly added | ${pdfFiles.length} PDFs indexed`
);
console.log(
  `Totals: ${catalog.series.length} series | ${catalog.lessons.length} lessons | ${totalGb} GB audio | Catalog JSON: ${catalogMb} MB`
);
if (addedSummary.length > 0) {
  const bySeries = {};
  for (const a of addedSummary) bySeries[a.series] = (bySeries[a.series] || 0) + 1;
  console.log('Newly added breakdown:');
  for (const [k, v] of Object.entries(bySeries)) console.log(`  +${v} -> ${k}`);
}
console.log('Updated: mobile/src/api/importedCatalog.json and supabase/seed_abunibras.sql');
