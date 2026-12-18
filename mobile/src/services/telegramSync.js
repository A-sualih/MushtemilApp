import { dbGetSyncState, dbUpsertSyncedLessons } from '../db/database';

const CHANNEL_FEED_URL = 'https://t.me/s/AbuNibrase_and_Namuse';

function cleanHtml(s = '') {
  return s
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function cleanFullText(rawText = '') {
  return rawText
    .split('\n')
    .map((l) => l.trim())
    .filter((line) => {
      if (!line) return false;
      if (/^(?:👇|👉|🔺|🔴|🟢|🔵|👌|📲|🔗|🌐|💬|📞)*\s*(?:https?:\/\/|t\.me\/|www\.)/i.test(line)) return false;
      if (/ለቀጥታ\s*ስርጭት|ለድምፅ|ቻናላችንን\s*ይቀላቀሉ|አጠቃላይ\s*ፕሮግራሞቻችን|በሶሻል\s*ሚዲያ|ለአስተያየት/i.test(line)) return false;
      if (/^@[a-zA-Z0-9_]+$/.test(line) || !/[\p{L}\p{N}]/u.test(line)) return false;
      return true;
    })
    .map((l) => l.replace(/https?:\/\/(?:t\.me|telegram\.me)\/[^\s]+/gi, '').trim())
    .join('\n')
    .trim();
}

function isAbuName(s = '') {
  return /አቡ\s*ኒብራስ|አቡኒብራስ|አቡ\s*ንብራስ|አብ\s*ኒብራስ|ሙስጦፋ|ሙስጠፋ|أبو\s*نبراس|أبي\s*نبراس/i.test(s);
}

function isOtherSpeaker(s = '') {
  return /አቡ\s*ኡሳማ|አቡ\s*አመቲ|አቡ\s*ጀእፈር|አቡል\s*አባስ|አቡ\s*ዓምሪላህ|አቡ\s*ናሙስ|ነስረድን|ሙሀመድ\s*ስሩር|ግጥም|አቡ\s*ሀቢባ|ሸህ\s*በድሩ|አቡ\s*ነጃት/i.test(
    s
  );
}

function isNonDerseAnnouncement(title = '', text = '', audioSrc = '') {
  const combined = `${title}\n${text}`;
  if (/We're talking about|Click the link|s\.imoim\.net/i.test(combined)) return true;
  if (/^[0-9\uFE0F\u20E3\s]+$/.test(text.trim())) return true;
  if (audioSrc || /ሪከርድ\s*ቁጥር|ክፍል\s*\d+|ርዝመት|ረዝመቱ|⏱|🕔|🕰/i.test(combined)) return false;
  return /አስደሳች\s*ዜና|ሰበር\s*ዜና|አዋጅ\s*አዋጅ|بشرى\s*سارة|የደስታ\s*ብስራታችን|ፕሮግራሙ\s*የሚጀምርበት|ነገን\s*እሁድን|ቀጠሮ\s*አለን|ገባ\s*ገባ\s*በሉማ|ተጀመረ\s*ተጀመረ|ቂርአት\s*የሚጀምረው|ከመግሪብ\s*በኋላ\s*ይኖራል|ደርስ\s*ይኖረናል|እንኳን\s*ለ.*ኢደል|ግጥሞቹ|ጦሳ\s*ጦሳነት/i.test(
    combined
  );
}

function classifySyncedLesson(title = '', text = '') {
  const txt = `${title}\n${text}`;
  if (/(?:^|\s)(?:ሶርፍ|الصرف|علم\s*الصرف|መቅሱድ|መቅሡድ|المقصود|لامية\s*الأفعال|متن\s*البناء)(?:$|\s)/i.test(txt)) {
    return { category_id: '11111111-1111-1111-1111-111111111110', category_name: 'Sarf', series_id: null, series_title: null };
  }
  if (/(?:^|\s)(?:ነህው|النحو|علم\s*النحو|አጁሩሚያ|الآجرومية|ሙምቲእ|ሙተሚማ|متممة|إعراب|ኢዕራብ)(?:$|\s)/i.test(txt)) {
    return { category_id: '11111111-1111-1111-1111-111111111108', category_name: 'Nahw', series_id: null, series_title: null };
  }
  if (/ጥያቄና\s*መልስ|ፈትዋ|ፈተዋ|فتاوى|فتوى/i.test(txt)) {
    return {
      category_id: '11111111-1111-1111-1111-111111111109',
      category_name: 'Fiqh & Q&A',
      series_id: '44444444-4444-4444-4444-444444440003',
      series_title: 'የእሁድ ማታ ጥያቄና መልስ (ፈትዋ)',
    };
  }
  if (/ኹጥባ|خطبة/i.test(txt)) {
    return { category_id: '11111111-1111-1111-1111-111111111106', category_name: 'Khutbah', series_id: null, series_title: null };
  }
  if (/ተውሂድ|ተውሒድ|توحيد|ሽርክ|شرك|ዓቂዳ|አቂዳ|عقيدة/i.test(title)) {
    return { category_id: '11111111-1111-1111-1111-111111111101', category_name: 'Aqeedah', series_id: null, series_title: null };
  }
  if (/መንሀጅ|منهج|ሰለፍያ|السلفية|ቢድዓ|بدعة/i.test(title)) {
    return { category_id: '11111111-1111-1111-1111-111111111102', category_name: 'Manhaj', series_id: null, series_title: null };
  }
  if (/ተፍሲር|تفسير|ሲራ|السيرة|ታሪክ/i.test(title)) {
    return { category_id: '11111111-1111-1111-1111-111111111103', category_name: 'Tafsir & Seerah', series_id: null, series_title: null };
  }
  if (/ሐዲስ|ሀዲስ|ሀድስ|حديث/i.test(title)) {
    return { category_id: '11111111-1111-1111-1111-111111111104', category_name: 'Hadith', series_id: null, series_title: null };
  }
  if (/ሶብር|الصبر|ምቀኝነት|ቀልብ|ተዋዱዕ|ዙህድ|አኽላቅ/i.test(title)) {
    return { category_id: '11111111-1111-1111-1111-111111111105', category_name: 'Tazkiyah & Adab', series_id: null, series_title: null };
  }
  return { category_id: '11111111-1111-1111-1111-111111111107', category_name: 'Muhadara & Nasiha', series_id: null, series_title: null };
}

function parseTelegramPage(html) {
  const posts = [];
  const blocks = html.split('<div class="tgme_widget_message_wrap');
  for (let i = 1; i < blocks.length; i++) {
    const block = blocks[i];
    const idMatch = block.match(/data-post="AbuNibrase_and_Namuse\/(\d+)"/);
    if (!idMatch) continue;
    const id = Number(idMatch[1]);
    const dateMatch = block.match(/datetime="([^"]+)"/);
    const textMatch = block.match(/class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/);
    const docTitleMatch = block.match(/class="tgme_widget_message_document_title[^"]*"[^>]*>([\s\S]*?)<\/div>/);
    const docExtraMatch = block.match(/class="tgme_widget_message_document_extra[^"]*"[^>]*>([\s\S]*?)<\/div>/);
    const audioSrcMatch = block.match(/<audio[^>]+src="([^"]+)"/);

    posts.push({
      id,
      date: dateMatch?.[1] || new Date().toISOString(),
      docTitle: cleanHtml(docTitleMatch?.[1] || ''),
      docExtra: cleanHtml(docExtraMatch?.[1] || ''),
      audioSrc: audioSrcMatch?.[1] || '',
      text: cleanHtml(textMatch?.[1] || ''),
    });
  }
  return posts;
}

/**
 * Incrementally syncs new Sheikh Abu Nibras posts from t.me/s/AbuNibrase_and_Namuse.
 * Stops as soon as pagination reaches already-synced post IDs.
 */
export async function syncNewLessonsFromTelegram({ onProgress } = {}) {
  const currentState = await dbGetSyncState();
  const stopAtId = currentState.maxPostId || 0;

  let before = null;
  let page = 0;
  let highestSeenId = stopAtId;
  const collectedLessons = [];
  const failedPosts = [];
  const seenIds = new Set();

  while (page < 40) {
    const url = before ? `${CHANNEL_FEED_URL}?before=${before}` : CHANNEL_FEED_URL;
    let html = '';
    try {
      const response = await fetch(url);
      if (!response.ok) {
        failedPosts.push({ post_id: `page:${before || 'latest'}`, reason: `HTTP ${response.status}` });
        break;
      }
      html = await response.text();
    } catch (err) {
      failedPosts.push({
        post_id: `page:${before || 'latest'}`,
        reason: err?.message || 'Network unavailable (CORS or offline)',
      });
      break;
    }

    const parsed = parseTelegramPage(html);
    if (parsed.length === 0) break;

    let minId = Infinity;
    let reachedOld = false;

    for (const p of parsed) {
      if (p.id < minId) minId = p.id;
      if (p.id > highestSeenId) highestSeenId = p.id;
      if (p.id <= stopAtId) {
        reachedOld = true;
        continue;
      }
      if (seenIds.has(p.id)) continue;
      seenIds.add(p.id);

      try {
        if (/\.(apk|pdf|zip|rar|exe|jpg|png|mp4)$/i.test(p.docTitle)) continue;
        if (isOtherSpeaker(p.docExtra) || isOtherSpeaker(p.text)) continue;
        if (!isAbuName(p.docExtra) && !isAbuName(p.docTitle) && !isAbuName(p.text)) continue;

        const fullText = cleanFullText(p.text);
        if (!p.docTitle && fullText.length < 120) continue;

        const title =
          p.docTitle && !/^(Audio|\d+)$/i.test(p.docTitle)
            ? p.docTitle
            : fullText.split('\n')[0]?.slice(0, 120) || `ሸይኽ አቡ ኒብራስ #${p.id}`;

        if (isNonDerseAnnouncement(title, fullText, p.audioSrc)) continue;

        const target = classifySyncedLesson(title, fullText);
        collectedLessons.push({
          id: `tg-sync-${p.id}`,
          telegram_post_id: p.id,
          telegram_url: `https://t.me/AbuNibrase_and_Namuse/${p.id}`,
          series_id: target.series_id,
          series_title: target.series_title,
          category_id: target.category_id,
          category_name: target.category_name,
          part: null,
          title,
          full_text: fullText || title,
          speaker: 'ሸይኽ አቡ ኒብራስ ሙስጦፋ',
          book_author: '',
          audio_url: p.audioSrc || '',
          duration_sec: 0,
          size_mb: 0,
          published_at: p.date,
        });
      } catch (postErr) {
        failedPosts.push({ post_id: p.id, reason: postErr?.message || 'Parse error' });
      }
    }

    page++;
    const estimateTotal = Math.max(collectedLessons.length, page * 5);
    onProgress?.({
      fetchedCount: collectedLessons.length,
      totalEstimate: estimateTotal,
      currentPage: page,
      statusText: `Fetched ${collectedLessons.length} of ${estimateTotal} lessons`,
    });

    if (reachedOld || minId <= 1 || minId === Infinity) break;
    before = minId;
  }

  await dbUpsertSyncedLessons(collectedLessons, highestSeenId, failedPosts);
  return {
    addedCount: collectedLessons.length,
    maxPostId: highestSeenId,
    failedPosts,
  };
}
