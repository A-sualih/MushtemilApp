/**
 * Parses full lesson text into styled blocks (Quran, Hadith, Salaf Sayings, Wake-up Reminders, Prose)
 * without ever shortening or paraphrasing the original content.
 */
export function parseLessonBlocks(fullText = '') {
  const paragraphs = String(fullText)
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return paragraphs.map((text, index) => {
    // 1. Quran verses (guillemets ﴿...﴾ or explicit Quran introduction)
    if (/[﴿﴾]/.test(text) || /قال\s*(?:الله\s*)?تعالى|قول\s*الله\s*تعالى|قُلْ\s*هُوَ|يَا\s*أَيُّهَا\s*الَّذِينَ\s*آمَنُوا/i.test(text)) {
      return { id: `blk-${index}`, type: 'quran', text };
    }

    // 2. Hadith
    if (
      /قال\s*رسول\s*الله|عن\s*(?:أبي|عبد|عمر|عائشة|أنس)|حديث|ሐዲስ|ሀዲስ|ነብዩ\s*\(?\s*ﷺ|عليه\s*وسلم/i.test(
        text
      )
    ) {
      return { id: `blk-${index}`, type: 'hadith', text };
    }

    // 3. Salaf sayings / scholars quotes
    if (
      /قال\s*(?:ابن|الإمام|شيخ\s*الإسلام|الحسن|الفضيل|سفيان|أحمد)|ኢብኑል\s*ቀይም|ኢብኑ\s*ተይሚያህ|ከቀደምቶች|ከሰለፎች|ታላቁ\s*(?:አሊም|ሊቅ)|ዑለማኦች/i.test(
        text
      )
    ) {
      return { id: `blk-${index}`, type: 'salaf', text };
    }

    // 4. Wake-up reminders / strong callouts
    if (
      /ማሳሰቢያ|ተጠንቀቅ|አደራ|ወንድሜ|እህቴ|ነሲሐ|ነሲሀ|❗️|⚠️|አትዘናጋ|ንቃ|ልብ\s*በል/i.test(text)
    ) {
      return { id: `blk-${index}`, type: 'reminder', text };
    }

    return { id: `blk-${index}`, type: 'prose', text };
  });
}
