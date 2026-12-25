#!/usr/bin/env node
/**
 * Imports a Telegram Desktop HTML export (messages.html, messages2.html, ...)
 * from t.me/abdelahyimer into mobile/src/api/importedCatalog.json (merging safely
 * with existing text lessons from t.me/AbuNibrase_and_Namuse).
 *
 * Uses the channel's own PDF book header posts as chapter markers so even
 * generically-named audio files (001.mp3, 43.amr, 001 (2).mp3) are grouped
 * into their exact Kitab series with the right category!
 *
 * Usage:
 *   node scripts/import-telegram-html.mjs "C:\Users\hp\Documents\Abunibras" [--dry-run] [--cdn-base=https://huggingface.co/datasets/<user>/<repo>/resolve/main]
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const args = process.argv.slice(2);
const exportDirArg = args.find((a) => !a.startsWith('--'));
const isDryRun = args.includes('--dry-run');
const cdnArg = args.find((a) => a.startsWith('--cdn-base='));
const cdnBase = cdnArg ? cdnArg.slice('--cdn-base='.length).replace(/\/+$/, '') : '';

if (!exportDirArg) {
  console.error(
    'Usage: node scripts/import-telegram-html.mjs <export-dir> [--dry-run] [--cdn-base=<url>]'
  );
  process.exit(1);
}

const exportDir = path.resolve(exportDirArg);
if (!fs.existsSync(exportDir)) {
  console.error(`Export directory not found: ${exportDir}`);
  process.exit(1);
}

const AUDIO_EXT_RE = /\.(mp3|m4a|aac|ogg|opus|wav|flac|amr)$/i;
const PDF_EXT_RE = /\.pdf$/i;

const CATEGORY_MAP = {
  aqeedah: { id: '11111111-1111-1111-1111-111111111101', name: 'Aqeedah' },
  manhaj: { id: '11111111-1111-1111-1111-111111111102', name: 'Manhaj' },
  tafsir: { id: '11111111-1111-1111-1111-111111111103', name: 'Tafsir & Seerah' },
  hadith: { id: '11111111-1111-1111-1111-111111111104', name: 'Hadith' },
  tazkiyah: { id: '11111111-1111-1111-1111-111111111105', name: 'Tazkiyah & Adab' },
  khutbah: { id: '11111111-1111-1111-1111-111111111106', name: 'Khutbah' },
  muhadara: { id: '11111111-1111-1111-1111-111111111107', name: 'Muhadara & Nasiha' },
  nahw: { id: '11111111-1111-1111-1111-111111111108', name: 'Nahw (Grammar)' },
  fiqh: { id: '11111111-1111-1111-1111-111111111109', name: 'Fiqh & Q&A' },
  sarf: { id: '11111111-1111-1111-1111-111111111110', name: 'Sarf' },
};

function decodeEntities(str = '') {
  return String(str)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&laquo;/g, '«')
    .replace(/&raquo;/g, '»')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function decodeHtmlText(str = '') {
  return decodeEntities(
    String(str)
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
  )
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function stableUuid(seed) {
  const hex = crypto.createHash('md5').update(seed).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function parseTelegramDate(titleStr = '') {
  const m = titleStr.match(/(\d{2})\.(\d{2})\.(\d{4})\s+(\d{2}):(\d{2}):(\d{2})/);
  if (!m) return new Date().toISOString();
  const [, dd, mm, yyyy, hh, min, ss] = m;
  return new Date(`${yyyy}-${mm}-${dd}T${hh}:${min}:${ss}+03:00`).toISOString();
}

function parseDurationSec(statusText = '') {
  const clean = statusText.trim();
  const parts = clean.match(/^(\d+):(\d{2})(?::(\d{2}))?$/);
  if (!parts) return 0;
  if (parts[3] !== undefined) {
    return Number(parts[1]) * 3600 + Number(parts[2]) * 60 + Number(parts[3]);
  }
  return Number(parts[1]) * 60 + Number(parts[2]);
}

function extractPartNumber(text = '', fileName = '') {
  const base = path.basename(fileName, path.extname(fileName));
  const tagged =
    text.match(/(?:ክፍል|part|درس|رقم|حلقة|#)\s*[-:_]?\s*(\d{1,4})/i) ||
    base.match(/(?:part|ክፍል|درس|p|ep)\s*[-_#]?\s*(\d{1,4})/i);
  if (tagged) return Number(tagged[1]);

  const leading = base.match(/^\(?(\d{1,4})\b/);
  if (leading) return Number(leading[1]);

  const trailing =
    text.match(/\b(\d{1,4})\s*$/) || base.match(/(\d{1,4})\s*(?:\(\d+\))?$/);
  return trailing ? Number(trailing[1]) : null;
}

function cleanCaption(raw = '') {
  return String(raw)
    .replace(/https?:\/\/t\.me\/\S+/gi, '')
    .replace(/@kitab_pdf/gi, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F1E6}-\u{1F1FF}]/gu, '')
    .replace(/\uFE0F|\u200D|\uFFFD/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function stripTatweel(s = '') {
  return String(s).replace(/\u0640/g, '');
}

const CANONICAL_SERIES = [
  { match: /رياض\s*الصالحين|ሪያዱ\s*ሷሊሂን|ሪያዱ/i, name: 'ሪያዱ ሷሊሂን', ar: 'رياض الصالحين', cat: 'hadith' },
  { match: /الأصول\s*الثلاثة|اصول\s*الثلاثة|ኡሱሉ\s*ሰላሳ/i, name: 'ኡሱሉ ሰላሳ', ar: 'الأصول الثلاثة', cat: 'aqeedah' },
  { match: /القواعد\s*[اﻷأ]ربع|ቀዋኢዱል\s*አርባ|ቀዋዒዱል\s*አርበዕ/i, name: 'ቀዋኢዱል አርባዕ', ar: 'القواعد الأربع', cat: 'aqeedah' },
  { match: /شروط\s*الصلا[ةت]|ሹሩጡ\s*ሶላት/i, name: 'ሹሩጡ ሶላት ወአርካኑሃ', ar: 'شروط الصلاة وأركانها', cat: 'fiqh' },
  { match: /كتاب\s*التوحيد|book_of_tawheed|ኪታቡ\s*ተውሂድ/i, name: 'ኪታቡ ተውሒድ', ar: 'كتاب التوحيد', cat: 'aqeedah' },
  { match: /الأربعين|أربعين\s*النووية|አርበዒነ|አርበኢነ|ነወዊያ/i, name: 'አርበዒነ አነወዊያ', ar: 'الأربعين النووية', cat: 'hadith' },
  { match: /الدروس\s*المهمة|ዱሩሱል\s*ሙሂማ/i, name: 'ዱሩሱል ሙሂማ', ar: 'الدروس المهمة لعامة الأمة', cat: 'fiqh' },
  { match: /معنى\s*لا\s*إله\s*إلا\s*الله|መእና\s*ላኢላሀ|መዕና\s*ላ/i, name: 'መዕና ላ ኢላሀ ኢለላህ', ar: 'معنى لا إله إلا الله', cat: 'aqeedah' },
  { match: /ضلالات\s*الأحباش|ዶላለቱል\s*አህባሽ/i, name: 'ዶላለቱል አሕባሽ', ar: 'ضلالات الأحباش', cat: 'manhaj' },
  { match: /هداية\s*المستفيد|هداية\s*المستفد|ሂዳየቱል\s*ሙስተፊድ/i, name: 'ሂዳየቱል ሙስተፊድ (ተጅዊድ)', ar: 'هداية المستفيد في أحكام التجويد', cat: 'tafsir' },
  { match: /عمدة[_\s]*الأحكام|مسك\s*الختام|ኡምደቱል\s*አህካም/i, name: 'ኡምደቱል አሕካም', ar: 'عمدة الأحكام', cat: 'hadith' },
  { match: /منكرات[_\s]*شائعة|ሙንከራት/i, name: 'ሙንከራቱን ሻኢዐህ', ar: 'منكرات شائعة في المجتمعات', cat: 'manhaj' },
  { match: /مسائل\s*الجاهلية|መሳኢሉል\s*ጃሂልያ/i, name: 'መሳኢሉል ጃሂሊያ', ar: 'مسائل الجاهلية', cat: 'aqeedah' },
  { match: /رسالة[_\s]*أخوية|لماذا\s*تركت|ሪሳለቱን\s*አኸዊየህ/i, name: 'ሪሳለቱን አኸዊያ', ar: 'رسالة أخوية لماذا تركت دعوة الإخوان', cat: 'manhaj' },
  { match: /من\s*أصول\s*عقيدة|ሚን\s*ኡሱል/i, name: 'ሚን ኡሱሊ ዐቂደቲ አህሊ ሱና', ar: 'من أصول عقيدة أهل السنة والجماعة', cat: 'aqeedah' },
  { match: /alwejiz|الوجيز|አል\s*ወጂዝ/i, name: 'አል-ወጂዝ ፊ ዐቂደቲ አስ-ሰለፍ', ar: 'الوجيز في عقيدة السلف', cat: 'aqeedah' },
  { match: /ቁጥብያ|قطبية|2aed633d9e1e41f29a5d39c429aeaf44/i, name: 'ረድ ዐለል ቁጥቢያ', ar: 'الرد على القطبية', cat: 'manhaj' },
  { match: /الصوفية\s*في\s*ميزان|አሱፍያ|صوفية/i, name: 'አስ-ሱፊያ ፊ ሚዛኒል ኪታብ ወሱና', ar: 'الصوفية في ميزان الكتاب والسنة', cat: 'manhaj' },
  { match: /نواقض\s*الإسلام|ነዋቂዱል\s*ኢስላም/i, name: 'ነዋቂዱል ኢስላም', ar: 'نواقض الإسلام', cat: 'aqeedah' },
  { match: /تنبيهات\s*على\s*أحكام|ተንቢሃት/i, name: 'ተንቢሃት ዐላ አሕካም', ar: 'تنبيهات على أحكام تختص بالمؤمنات', cat: 'fiqh' },
  { match: /الطحوية|الطحاوية|tohawya|ጦሀውያ|ጣሐዊያ/i, name: 'አል-ዐቂደቱ አጥ-ጦሓዊያ', ar: 'العقيدة الطحاوية', cat: 'aqeedah' },
  { match: /إتحاف[_\s]*القاري|شرح[_\s]*السنة|የሸርሁ\s*ሱና|በርበሃሪ/i, name: 'ሸርሑ ሱና (አል-በርበሃሪይ)', ar: 'شرح السنة للبربهاري', cat: 'aqeedah' },
  { match: /المبادئ\s*المفيدة|መባድኡል\s*ሙፊዳህ/i, name: 'መባዲኡል ሙፊዳህ', ar: 'المبادئ المفيدة في التوحيد والفقه والعقيدة', cat: 'aqeedah' },
  { match: /الإرشاد|الإرشاد|አልኢርሻድ/i, name: 'አል-ኢርሻድ ኢላ ሰሒሒል ኢዕቲቃድ', ar: 'الإرشاد إلى صحيح الاعتقاد', cat: 'aqeedah' },
  { match: /القواعد\s*الفقهية|ቀዋኢዱል\s*ፊቂሂያ/i, name: 'መንዙመቱል ቀዋዒዱል ፊቅሂያ', ar: 'منظومة القواعد الفقهية', cat: 'fiqh' },
  { match: /حلية\s*طالب\s*العلم|ሂልየቱ\s*ጧሊቢል|4_492923436532762274/i, name: 'ሒልየቱ ጧሊቢል ዒልም', ar: 'حلية طالب العلم', cat: 'tazkiyah' },
  { match: /البيقونية|በይቁንያ/i, name: 'አል-መንዙመቱል በይቁኒያ', ar: 'المنظومة البيقونية في مصطلح الحديث', cat: 'hadith' },
  { match: /لمعة\s*الإعتقاد|لمعة\s*الاعتقاد|lumea|ሉሚዐቱል|ሉምዐቱል/i, name: 'ሉምዐቱል ኢዕቲቃድ', ar: 'لمعة الاعتقاد', cat: 'aqeedah' },
  { match: /مجالس\s*شهر\s*رمضان|መጃሊሱ\s*ሸህሩ/i, name: 'መጃሊሱ ሸህሪ ረመዷን', ar: 'مجالس شهر رمضان', cat: 'fiqh' },
  { match: /menhag_elferqa|منهاج\s*الفرقة\s*الناجية|ፈርቀቱ/i, name: 'ሚንሃጁል ፊርቀቲ አን-ናጂያ', ar: 'منهاج الفرقة الناجية', cat: 'manhaj' },
  { match: /الصحيح[_\s]*المصفى|ሶሂሁል\s*ሙሶፋ|ሷሒሑል\s*ሙሰፋ/i, name: 'አስ-ሶሒሑል ሙሰፋ (ሲራ)', ar: 'الصحيح المصفى من سيرة النبي المصطفى', cat: 'tafsir' },
  { match: /متممة\s*الآجرومية|ሙተሚመቱል\s*አጅሩምያ/i, name: 'ሙተሚመቱል አጁሩሚያ', ar: 'متممة الآجرومية في علم العربية', cat: 'nahw' },
  { match: /التحفة\s*السنية|الحلل\s*الذهبية|tuhfah|ቱህፈ/i, name: 'ቱሕፈቱ ሰኒያ (ነሕው)', ar: 'التحفة السنية بشرح المقدمة الآجرومية', cat: 'nahw' },
  { match: /الاجرومية|الآجرومية|መትኑ\s*አጅሩምያ/i, name: 'መትኑል አጁሩሚያ', ar: 'متن الآجرومية', cat: 'nahw' },
  { match: /متن[_\s]*البناء|بناء\s*الأفعال|የቢናእ\s*ኪታብ/i, name: 'መትኑል ቢናእ (ሰርፍ)', ar: 'متن البناء في علم الصرف', cat: 'sarf' },
  { match: /المقصود|መቅሱድ|4_5841685190811846089/i, name: 'አል-መቅሱድ (ሰርፍ)', ar: 'المقصود في علم الصرف', cat: 'sarf' },
  { match: /الواجبات\s*المتحتمات|አልዋጅባት/i, name: 'አል-ዋጂባት አል-ሙተሐቲማት', ar: 'الواجبات المتحتمات المعرفة', cat: 'aqeedah' },
  { match: /النصح\s*السديد|አኑስሁ\s*ሰዲድ/i, name: 'አኑስሁ ሰዲድ', ar: 'النصح السديد', cat: 'manhaj' },
  { match: /ሀዚሂ\s*ደእወቱና|هذه\s*دعوتنا|hazihi\s*deawetuna/i, name: 'ሀዚሂ ደእወቱና ወአቂደቱና', ar: 'هذه دعوتنا وعقيدتنا', cat: 'aqeedah' },
  { match: /عقيدة\s*الواسطية|الواسطية|ዋሲጢያ/i, name: 'አል-ዐቂደቱል ዋሲጢያ', ar: 'العقيدة الواسطية', cat: 'aqeedah' },
  { match: /القواعد\s*المثلى|ቀዋዒዱል\s*ሙስላ/i, name: 'አል-ቀዋዒዱል ሙስላ', ar: 'القواعد المثلى', cat: 'aqeedah' },
  { match: /ኡሱሉ\s*ሲታ|الأصول\s*الستة/i, name: 'ሸርሕ ኡሱሉ ሲታ', ar: 'الأصول الستة', cat: 'aqeedah' },
  { match: /ቡሉጉል\s*መራም|بلوغ\s*المرام/i, name: 'ቡሉጉል መራም', ar: 'بلوغ المرام', cat: 'hadith' },
  { match: /الأجوبة\s*المفيدة|الاجوبة\s*المفيدة/i, name: 'አል-አጅዊበቱል ሙፊዳ', ar: 'الأجوبة المفيدة', cat: 'aqeedah' },
  { match: /تصريف\s*العزي/i, name: 'ሸርሕ ተስሪፉል ዒዚ', ar: 'شرح تصريف العزي', cat: 'sarf' },
  { match: /ሀመውየ|الحموية|حموية/i, name: 'አል-ፈታዋ አል-ሐመዊያ', ar: 'الفتوى الحموية الكبرى', cat: 'aqeedah' },
  { match: /اصول\s*في\s*التفسير|أصول\s*في\s*التفسير/i, name: 'ኡሱሉን ፊ ተፍሲር', ar: 'أصول في التفسير', cat: 'tafsir' },
];

function matchCanonical(str = '') {
  const cleaned = stripTatweel(str).normalize('NFC').replace(/\s+/g, ' ').trim();
  for (const rule of CANONICAL_SERIES) {
    if (rule.match.test(cleaned)) {
      return {
        name: rule.name,
        ar: rule.ar,
        category: CATEGORY_MAP[rule.cat],
      };
    }
  }
  return null;
}

function classifyCategory(seriesName = '', sampleText = '') {
  const canon = matchCanonical(`${seriesName} ${sampleText}`);
  if (canon) return canon.category;
  const hay = stripTatweel(`${seriesName} ${sampleText}`).toLowerCase();
  if (/نحو|آجروم|أجروم|متمم|تحفة|tuhfah|አጁሩሚ|ነሕው|nahw|كلام|إعراب|ضمائر|نكرة/.test(hay)) {
    return CATEGORY_MAP.nahw;
  }
  if (/صرف|تصريف|عزي|لامية|بناء|مقصود|رباعي|ثلاثي|መቅሱድ|ሰርፍ|sarf/.test(hay)) {
    return CATEGORY_MAP.sarf;
  }
  if (/رياض|أربعين|بلوغ|صحيح|بخاري|مسلم|حديث|بيقون|عمدة|ሐዲስ|hadith/.test(hay)) {
    return CATEGORY_MAP.hadith;
  }
  if (/تفسير|قرآن|سيرة|تاريخ|تجويد|ተፍሲር|ሲራ|seerah|tafsir/.test(hay)) {
    return CATEGORY_MAP.tafsir;
  }
  if (/فقه|صلاة|صيام|زكاة|حج|طهارة|فتاوى|فتوى|ጥያቄ|ፈትዋ|ፊቅህ|fiqh/.test(hay)) {
    return CATEGORY_MAP.fiqh;
  }
  if (/منهج|صوفية|إخوان|قطب|أحباش|بدع|مولد|መንሀጅ|manhaj/.test(hay)) {
    return CATEGORY_MAP.manhaj;
  }
  if (/تزكية|أدب|أخلاق|حلية|ذكر|دعاء|توبة|tazkiyah/.test(hay)) {
    return CATEGORY_MAP.tazkiyah;
  }
  if (/عقيدة|توحيد|أصول|كشف|شبهات|واسطية|طحاوية|نواقض|تطهير|لمعة|إرشاد|ስቲዋ|ተውሂድ|ዓቂዳ|aqeedah/.test(hay)) {
    return CATEGORY_MAP.aqeedah;
  }
  return CATEGORY_MAP.muhadara;
}

// Parse HTML messages in strict chronological order
const htmlFiles = fs
  .readdirSync(exportDir)
  .filter((f) => /^messages\d*\.html$/i.test(f))
  .sort((a, b) => {
    const na = Number((a.match(/(\d+)/) || [, 1])[1]);
    const nb = Number((b.match(/(\d+)/) || [, 1])[1]);
    return na - nb;
  });

console.log(`Found ${htmlFiles.length} HTML files: ${htmlFiles.join(', ')}`);

const messages = [];
let currentSection = null;
let missingOnDisk = 0;

for (const file of htmlFiles) {
  const html = fs.readFileSync(path.join(exportDir, file), 'utf8');
  const blocks = html.split('<div class="message ');

  for (let i = 1; i < blocks.length; i++) {
    const block = blocks[i];
    if (block.startsWith('service"')) continue;

    const idMatch = block.match(/id="message(\d+)"/);
    const postId = idMatch ? Number(idMatch[1]) : null;
    if (!postId) continue;

    const dateMatch = block.match(/class="pull_right date details" title="([^"]+)"/);
    const publishedAt = dateMatch ? parseTelegramDate(dateMatch[1]) : new Date().toISOString();

    const textMatch = block.match(/<div class="text">([\s\S]*?)<\/div>/);
    const rawText = textMatch ? decodeHtmlText(textMatch[1]) : '';

    const mediaMatch = block.match(
      /<a class="media [^"]*" href="([^"]+)"[\s\S]*?<div class="title bold">([\s\S]*?)<\/div>[\s\S]*?<div class="status details">([\s\S]*?)<\/div>/
    );

    if (!mediaMatch) {
      // Check if a plain text message announces a canonical Kitab section
      const clean = cleanCaption(rawText);
      const canon = matchCanonical(clean);
      if (canon) {
        currentSection = canon;
      }
      continue;
    }

    const relHref = decodeEntities(mediaMatch[1]);
    const mediaTitle = decodeHtmlText(mediaMatch[2]);
    const mediaStatus = decodeHtmlText(mediaMatch[3]);
    const diskPath = path.join(exportDir, ...relHref.split('/'));

    let sizeBytes = 0;
    if (fs.existsSync(diskPath)) {
      sizeBytes = fs.statSync(diskPath).size;
    } else {
      missingOnDisk++;
    }

    // PDF book header starts a new Kitab section!
    if (PDF_EXT_RE.test(relHref)) {
      const pdfCanon = matchCanonical(`${rawText} ${mediaTitle} ${path.basename(relHref)}`);
      if (pdfCanon) {
        currentSection = pdfCanon;
      }
    }

    messages.push({
      postId,
      publishedAt,
      rawText,
      relHref,
      mediaTitle,
      mediaStatus,
      sizeBytes,
      section: currentSection,
    });
  }
}

const audioMsgs = messages.filter((m) => AUDIO_EXT_RE.test(m.relHref));
const pdfMsgs = messages.filter((m) => PDF_EXT_RE.test(m.relHref));

console.log(
  `Parsed ${messages.length} media messages: ${audioMsgs.length} audio, ${pdfMsgs.length} PDFs (missing on disk: ${missingOnDisk}).`
);

const seriesMap = new Map();
const newLessons = [];
const manifest = [];
let totalAudioBytes = 0;
let amrCount = 0;

for (const m of audioMsgs) {
  const fileName = path.basename(m.relHref);
  const ext = path.extname(fileName).toLowerCase();
  if (ext === '.amr') amrCount++;
  totalAudioBytes += m.sizeBytes;

  const cleanedText = cleanCaption(m.rawText);
  const fileBase = path.basename(fileName, ext);

  // Priority: explicit canonical match in audio caption/filename -> active PDF chapter section -> fallback name
  const directCanon = matchCanonical(`${cleanedText} ${fileBase}`);
  const chosen = directCanon || m.section;

  const seriesName = chosen
    ? chosen.name
    : cleanCaption(fileBase)
        .replace(/(?:ክፍል|part|درس|حلقة)\s*[-:_]?\s*\d{1,4}.*$/i, '')
        .replace(/^\d{1,4}[\s\-_.]+/, '')
        .replace(/[\s\-_.]+\d{1,4}\s*$/, '')
        .trim() || 'የተለያዩ ትምህርቶች (Mixed Audio)';

  const seriesAr = chosen ? chosen.ar : seriesName;
  const cat = chosen ? chosen.category : classifyCategory(seriesName, `${cleanedText} ${fileBase}`);

  const sizeMb = m.sizeBytes ? Number((m.sizeBytes / (1024 * 1024)).toFixed(2)) : 0;
  const durationSec = parseDurationSec(m.mediaStatus);
  const encodedRel = m.relHref
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  const audioUrl = cdnBase ? `${cdnBase}/${encodedRel}` : '';

  if (!seriesMap.has(seriesName)) {
    seriesMap.set(seriesName, {
      id: stableUuid(`abunibras-series:${seriesName}`),
      title_am: seriesName,
      title_ar: seriesAr,
      category_id: cat.id,
      category_name: cat.name,
      author: 'ሸይኽ አቡ ኒብራስ ሙስጦፋ',
      book_author: '',
      total_parts: 0,
      is_completed: true,
      description: 'Audio Kitab series from t.me/abdelahyimer',
      lessons: [],
    });
  }

  const series = seriesMap.get(seriesName);
  const cleanTitle = cleanedText.split('\n')[0]?.trim() || m.mediaTitle || fileBase;
  const part = extractPartNumber(cleanTitle, fileName) || series.lessons.length + 1;
  const lessonId = stableUuid(`abdelahyimer:${m.postId}:${fileName}`);

  const lesson = {
    id: lessonId,
    telegram_post_id: m.postId,
    telegram_url: `https://t.me/abdelahyimer/${m.postId}`,
    series_id: series.id,
    series_title: series.title_am,
    category_id: series.category_id,
    category_name: series.category_name,
    part,
    title: cleanTitle,
    full_text: cleanedText || cleanTitle,
    speaker: 'ሸይኽ አቡ ኒብራስ ሙስጦፋ',
    book_author: '',
    audio_url: audioUrl,
    audio_file_rel: m.relHref,
    duration_sec: durationSec,
    size_mb: sizeMb,
    published_at: m.publishedAt,
  };

  series.lessons.push(lesson);
  newLessons.push(lesson);
  manifest.push({
    id: lessonId,
    postId: m.postId,
    relPath: m.relHref,
    series: seriesName,
    part,
    sizeMb,
    ext,
  });
}

// Demote single-lesson pseudo-series to standalone
const finalSeries = [];
for (const s of seriesMap.values()) {
  if (s.lessons.length >= 2) {
    s.total_parts = s.lessons.length;
    const { lessons: _l, category_name: _cn, ...cleanSeries } = s;
    finalSeries.push(cleanSeries);
  } else {
    const only = s.lessons[0];
    only.series_id = null;
    only.series_title = null;
  }
}

finalSeries.sort((a, b) => b.total_parts - a.total_parts);

console.log(
  `Grouped into ${finalSeries.length} multi-part series + ${newLessons.filter((l) => !l.series_id).length} standalone audio lessons.`
);
console.log(
  `Total audio size: ${(totalAudioBytes / (1024 * 1024 * 1024)).toFixed(2)} GB (.amr files: ${amrCount})`
);
console.log('\nDetected series:');
for (const s of finalSeries) {
  console.log(`  [${String(s.total_parts).padStart(3)}] ${s.title_am}`);
}

const catCounts = {};
for (const l of newLessons) {
  catCounts[l.category_name] = (catCounts[l.category_name] || 0) + 1;
}
console.log('\nCategory breakdown (audio lessons):');
for (const [k, v] of Object.entries(catCounts).sort((a, b) => b[1] - a[1])) {
  console.log(`  ${k}: ${v}`);
}

if (isDryRun) {
  console.log('\nDry run complete — no files written.');
  process.exit(0);
}

// Merge cleanly with existing mobile/src/api/importedCatalog.json (preserving t.me/AbuNibrase_and_Namuse text lessons)
const catalogPath = path.resolve('mobile/src/api/importedCatalog.json');
const existingCatalog = fs.existsSync(catalogPath)
  ? JSON.parse(fs.readFileSync(catalogPath, 'utf8'))
  : { series: [], lessons: [] };

const existingSeries = (existingCatalog.series || []).filter(
  (s) => !String(s.description || '').includes('t.me/abdelahyimer')
);
const existingLessons = (existingCatalog.lessons || []).filter(
  (l) => !String(l.telegram_url || '').includes('t.me/abdelahyimer/')
);

const mergedSeries = [...existingSeries, ...finalSeries];
const mergedLessons = [...existingLessons, ...newLessons];

fs.writeFileSync(
  catalogPath,
  JSON.stringify({
    max_post_id: existingCatalog.max_post_id || 0,
    series: mergedSeries,
    lessons: mergedLessons,
  }),
  'utf8'
);

const manifestPath = path.resolve('scripts/abunibras-audio-manifest.json');
fs.writeFileSync(
  manifestPath,
  JSON.stringify({
    exportDir,
    totalAudioFiles: audioMsgs.length,
    totalPdfFiles: pdfMsgs.length,
    amrFiles: amrCount,
    totalAudioGb: Number((totalAudioBytes / (1024 * 1024 * 1024)).toFixed(2)),
    pdfs: pdfMsgs.map((p) => ({
      postId: p.postId,
      relPath: p.relHref,
      title: cleanCaption(p.rawText) || p.mediaTitle,
      sizeMb: Number((p.sizeBytes / (1024 * 1024)).toFixed(2)),
    })),
    audio: manifest,
  }),
  'utf8'
);

const catalogMb = (fs.statSync(catalogPath).size / (1024 * 1024)).toFixed(2);
console.log(
  `\nMerged catalog written: ${mergedSeries.length} series, ${mergedLessons.length} total lessons (${existingLessons.length} existing text + ${newLessons.length} Abunibras audio) -> ${catalogMb} MB`
);
console.log(`Manifest written: ${manifestPath}`);
