#!/usr/bin/env node
/**
 * Imports a Telegram Desktop chat export (result.json) from t.me/abdelahyimer
 * into:
 *   1. supabase/seed_imported.sql (series & lessons)
 *   2. mobile/src/api/importedCatalog.json (optional local mobile preview)
 *
 * Usage:
 *   node scripts/import-telegram-export.mjs <path-to-result.json> [cdnBaseUrl]
 *
 * Example:
 *   node scripts/import-telegram-export.mjs ./exports/result.json https://cdn.mushtemil.org/audio
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const [, , inputPath, cdnBaseUrl = 'https://your-r2-cdn.example.com/audio'] = process.argv;

if (!inputPath) {
  console.error('Usage: node scripts/import-telegram-export.mjs <path-to-result.json> [cdnBaseUrl]');
  process.exit(1);
}

const raw = JSON.parse(fs.readFileSync(path.resolve(inputPath), 'utf8'));
const messages = Array.isArray(raw.messages) ? raw.messages : [];

function flattenText(textField) {
  if (typeof textField === 'string') return textField;
  if (Array.isArray(textField)) {
    return textField
      .map((part) => (typeof part === 'string' ? part : part?.text || ''))
      .join('');
  }
  return '';
}

function stableUuid(seed) {
  const hex = crypto.createHash('md5').update(seed).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function sqlEscape(str = '') {
  return String(str).replace(/'/g, "''");
}

function extractPartNumber(text) {
  const match = text.match(/(?:ክፍል|part|درس|رقم|#)\s*[-:_]?\s*(\d+)/i) || text.match(/\b(\d{1,3})\b/);
  return match ? Number(match[1]) : null;
}

const DEFAULT_CATEGORY_ID = '11111111-1111-1111-1111-111111111101'; // Aqeedah default
const seriesMap = new Map();
const lessons = [];

for (const msg of messages) {
  if (msg.type !== 'message') continue;
  const isAudio =
    msg.media_type === 'audio_file' ||
    msg.media_type === 'voice_message' ||
    /\.(mp3|m4a|ogg|opus)$/i.test(msg.file || '');
  if (!isAudio) continue;

  const caption = flattenText(msg.text).trim();
  const fileName = msg.file ? path.basename(msg.file) : `lesson_${msg.id}.mp3`;
  const title = caption.split('\n')[0]?.trim() || msg.title || fileName.replace(/\.[^.]+$/, '');
  const performer = msg.performer || 'ሸይኽ አቡ ኒብራስ ሙስጦፋ';

  // Derive series name by stripping trailing part number / extension
  const seriesName = title
    .replace(/(?:ክፍል|part|درس)\s*[-:_]?\s*\d+.*$/i, '')
    .replace(/[-_]\s*\d+\s*$/, '')
    .trim() || 'ያልተመደቡ ትምህርቶች';

  if (!seriesMap.has(seriesName)) {
    seriesMap.set(seriesName, {
      id: stableUuid(`series:${seriesName}`),
      title_am: seriesName,
      title_ar: seriesName,
      category_id: DEFAULT_CATEGORY_ID,
      author: performer,
      total_parts: 0,
    });
  }

  const series = seriesMap.get(seriesName);
  const part = extractPartNumber(title) || series.total_parts + 1;
  series.total_parts = Math.max(series.total_parts, part);

  const cleanBase = cdnBaseUrl.replace(/\/$/, '');
  lessons.push({
    id: stableUuid(`lesson:${msg.id}:${fileName}`),
    series_id: series.id,
    series_title: series.title_am,
    category_id: DEFAULT_CATEGORY_ID,
    part,
    title,
    speaker: performer,
    audio_url: `${cleanBase}/${encodeURIComponent(fileName)}`,
    duration_sec: Number(msg.duration_seconds) || 0,
    size_mb: msg.file_size ? Number((msg.file_size / (1024 * 1024)).toFixed(2)) : 0,
    published_at: msg.date ? new Date(msg.date).toISOString() : new Date().toISOString(),
  });
}

const sqlLines = [
  '-- Auto-generated from Telegram Desktop JSON export',
  `-- Source channel: ${raw.name || 't.me/abdelahyimer'} (${lessons.length} audio lessons, ${seriesMap.size} series)`,
  '',
];

for (const s of seriesMap.values()) {
  sqlLines.push(
    `INSERT INTO public.series (id, title_am, title_ar, category_id, author, total_parts, is_completed) VALUES ('${s.id}', '${sqlEscape(s.title_am)}', '${sqlEscape(s.title_ar)}', '${s.category_id}', '${sqlEscape(s.author)}', ${s.total_parts}, true) ON CONFLICT (id) DO NOTHING;`
  );
}

sqlLines.push('');

for (const l of lessons) {
  sqlLines.push(
    `INSERT INTO public.lessons (id, series_id, category_id, part, title, audio_url, duration_sec, size_mb, status, published_at) VALUES ('${l.id}', '${l.series_id}', '${l.category_id}', ${l.part}, '${sqlEscape(l.title)}', '${sqlEscape(l.audio_url)}', ${l.duration_sec}, ${l.size_mb}, 'published', '${l.published_at}') ON CONFLICT DO NOTHING;`
  );
}

fs.writeFileSync(path.resolve('supabase/seed_imported.sql'), sqlLines.join('\n') + '\n', 'utf8');
fs.writeFileSync(
  path.resolve('mobile/src/api/importedCatalog.json'),
  JSON.stringify({ series: [...seriesMap.values()], lessons }, null, 2),
  'utf8'
);

console.log(`Imported ${seriesMap.size} series and ${lessons.length} audio lessons.`);
console.log('Generated: supabase/seed_imported.sql and mobile/src/api/importedCatalog.json');
