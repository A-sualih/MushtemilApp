#!/usr/bin/env node
/**
 * Syncs audio files uploaded to a public Hugging Face Dataset (or Model) repo
 * into mobile/src/api/importedCatalog.json and supabase/seed_abunibras.sql.
 *
 * Recommended Hugging Face folder layout:
 *   usul-thalathah/001.mp3
 *   mutammimah/001.mp3 ... 069.mp3
 *   al-mumti/001.mp3
 *   kashf-shubuhat/001.mp3
 *   qa/001.mp3 ... 062.mp3
 *   (or any descriptive filenames containing series name + part number)
 *
 * Usage:
 *   node scripts/sync-huggingface-audio.mjs https://huggingface.co/datasets/<owner>/<repo>
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const [, , hfUrl] = process.argv;

if (!hfUrl) {
  console.error('Usage: node scripts/sync-huggingface-audio.mjs https://huggingface.co/datasets/<owner>/<repo>');
  process.exit(1);
}

const parsed = hfUrl.trim().replace(/\/+$/, '').match(/huggingface\.co\/(datasets\/)?([^/]+)\/([^/]+)/i);
if (!parsed) {
  console.error('Invalid Hugging Face URL. Expected: https://huggingface.co/datasets/<owner>/<repo>');
  process.exit(1);
}

const isDataset = Boolean(parsed[1]);
const owner = parsed[2];
const repo = parsed[3];
const kind = isDataset ? 'datasets' : 'models';
const apiUrl = `https://huggingface.co/api/${kind}/${owner}/${repo}/tree/main?recursive=true`;
const resolvePrefix = isDataset
  ? `https://huggingface.co/datasets/${owner}/${repo}/resolve/main`
  : `https://huggingface.co/${owner}/${repo}/resolve/main`;

console.log(`Fetching file list from: ${apiUrl}`);
const res = await fetch(apiUrl);
if (!res.ok) {
  console.error(`Failed to query Hugging Face API (${res.status}). Make sure the repo is public.`);
  process.exit(1);
}

const entries = await res.json();
const audioFiles = entries.filter(
  (e) => e.type === 'file' && /\.(mp3|m4a|aac|ogg|opus|wav)$/i.test(e.path)
);

console.log(`Found ${audioFiles.length} audio files on Hugging Face.`);

const catalogPath = path.resolve('mobile/src/api/importedCatalog.json');
const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));

function stableUuid(seed) {
  const hex = crypto.createHash('md5').update(seed).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function norm(s = '') {
  return decodeURIComponent(String(s))
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractPart(filePath) {
  const base = path.basename(filePath, path.extname(filePath));
  const m = base.match(/(?:part|ክፍል|درس|p)?\s*(\d{1,3})\b/i) || base.match(/(\d{1,3})$/);
  return m ? Number(m[1]) : null;
}

const FOLDER_TO_SERIES_HINT = [
  { hint: /usul|thalath|ኡሱል|ሰላሳ|الأصول/i, seriesId: '44444444-4444-4444-4444-444444440001' },
  { hint: /mumti|ሙምቲ|الممتع/i, seriesId: '44444444-4444-4444-4444-444444440002' },
  { hint: /qa|fatwa|ጥያቄ|ፈትዋ/i, seriesId: '44444444-4444-4444-4444-444444440003' },
  { hint: /dur|nadid|ነዲድ|الدر/i, seriesId: '44444444-4444-4444-4444-444444440004' },
  { hint: /kashf|shubuhat|ከሽፍ|كشف/i, seriesId: '44444444-4444-4444-4444-444444440005' },
  { hint: /fusul.*sir|sira|sirah|ፉሱል|ሲራ|الفصول/i, seriesId: '44444444-4444-4444-4444-444444440006' },
  { hint: /tathir|ተጥሒር|تطهير/i, seriesId: '44444444-4444-4444-4444-444444440007' },
  { hint: /mutammim|ሙተሚ|متممة/i, seriesId: '44444444-4444-4444-4444-444444440008' },
  { hint: /mawlid|መውሊድ/i, seriesId: '44444444-4444-4444-4444-444444440009' },
  { hint: /tarikh|seerah|history|ታሪክ|ነብያት/i, seriesId: '44444444-4444-4444-4444-444444440010' },
  { hint: /ramadan|ረመዷን|رمضان/i, seriesId: '44444444-4444-4444-4444-444444440011' },
  { hint: /maqsud|መቅሱድ|المقصود/i, seriesId: '44444444-4444-4444-4444-444444440012' },
  { hint: /siyam|fasting|صيام/i, seriesId: '44444444-4444-4444-4444-444444440013' },
  { hint: /istiwa|ስቲዋእ|الاستواء/i, seriesId: '44444444-4444-4444-4444-444444440014' },
  { hint: /salaf|ምክር/i, seriesId: '44444444-4444-4444-4444-444444440015' },
  { hint: /tuhfa|marakiz|تحفة/i, seriesId: '44444444-4444-4444-4444-444444440016' },
];

const seriesById = new Map(catalog.series.map((s) => [s.id, s]));
let matchedCount = 0;
let addedCount = 0;

for (const file of audioFiles) {
  const encodedPath = file.path.split('/').map(encodeURIComponent).join('/');
  const streamUrl = `${resolvePrefix}/${encodedPath}`;
  const sizeMb = file.size ? Number((file.size / (1024 * 1024)).toFixed(2)) : 0;
  const part = extractPart(file.path);
  const pathNorm = norm(file.path);

  const hintMatch = FOLDER_TO_SERIES_HINT.find((h) => h.hint.test(pathNorm));
  const series = hintMatch ? seriesById.get(hintMatch.seriesId) : null;

  // Try matching an existing lesson by (series_id + part) or exact title similarity
  let existing = null;
  if (series && part !== null) {
    existing = catalog.lessons.find((l) => l.series_id === series.id && l.part === part);
  }
  if (!existing) {
    const baseName = norm(path.basename(file.path, path.extname(file.path)));
    existing = catalog.lessons.find((l) => norm(l.title) === baseName || norm(l.title).includes(baseName));
  }

  if (existing) {
    existing.audio_url = streamUrl;
    if (sizeMb > 0) existing.size_mb = sizeMb;
    matchedCount++;
  } else {
    const baseTitle = path.basename(file.path, path.extname(file.path)).replace(/[_-]+/g, ' ').trim();
    catalog.lessons.push({
      id: stableUuid(`hf:${file.path}`),
      telegram_post_id: null,
      telegram_url: null,
      series_id: series?.id || null,
      series_title: series?.title_am || null,
      category_id: series?.category_id || '11111111-1111-1111-1111-111111111107',
      category_name: series ? 'Series' : 'Muhadara & Nasiha',
      part,
      title: baseTitle,
      speaker: 'ሸይኽ አቡ ኒብራስ ሙስጦፋ',
      book_author: series?.book_author || '',
      audio_url: streamUrl,
      duration_sec: 0,
      size_mb: sizeMb,
      published_at: new Date().toISOString(),
    });
    if (series) {
      series.total_parts = Math.max(series.total_parts, catalog.lessons.filter((l) => l.series_id === series.id).length);
    }
    addedCount++;
  }
}

fs.writeFileSync(catalogPath, JSON.stringify(catalog, null, 2), 'utf8');

const sqlEsc = (s = '') => String(s).replace(/'/g, "''");
const sqlLines = [
  '-- ============================================================================',
  `-- Synced Catalog with Hugging Face Audio (${owner}/${repo})`,
  `-- Total Series: ${catalog.series.length} | Total Lessons: ${catalog.lessons.length}`,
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

console.log(`Synced Hugging Face audio: ${matchedCount} existing lessons updated, ${addedCount} new lessons added.`);
console.log('Updated: mobile/src/api/importedCatalog.json and supabase/seed_abunibras.sql');
