import importedCatalog from './importedCatalog.json';

// Real catalog extracted from https://t.me/AbuNibrase_and_Namuse (Sheikh Abu Nibras Mustofa only)
// Audio files can be synced to Hugging Face / R2 via scripts/sync-huggingface-audio.mjs
export const CHANNEL_INFO = {
  title_am: 'የኪታብ ሪከርዶች ስብስብ — በሸይኽ አቡ ኒብራስ ሙስጦፋ',
  speaker_am: 'ሸይኽ አቡ ኒብራስ ሙስጦፋ',
  speaker_ar: 'الشيخ أبو نبراس مصطفى بن عبد الله',
  telegramUrl: 'https://t.me/AbuNibrase_and_Namuse',
  archiveUrl: 'https://t.me/abdelahyimer',
  contactHandle: '@Abdelah1357',
};

export const MOCK_CATEGORIES = [
  {
    id: '11111111-1111-1111-1111-111111111101',
    name_am: 'አቂዳ',
    name_ar: 'العقيدة',
    name_en: 'Aqeedah',
    parent_id: null,
    icon: 'book-open-page-variant',
    sort_order: 1,
  },
  {
    id: '11111111-1111-1111-1111-111111111102',
    name_am: 'መንሀጅ',
    name_ar: 'المنهج',
    name_en: 'Manhaj',
    parent_id: null,
    icon: 'compass-outline',
    sort_order: 2,
  },
  {
    id: '11111111-1111-1111-1111-111111111103',
    name_am: 'ተፍሲር እና ሲራ',
    name_ar: 'التفسير والسيرة',
    name_en: 'Tafsir & Seerah',
    parent_id: null,
    icon: 'book-open-variant',
    sort_order: 3,
  },
  {
    id: '11111111-1111-1111-1111-111111111104',
    name_am: 'ሐዲስ',
    name_ar: 'الحديث',
    name_en: 'Hadith',
    parent_id: null,
    icon: 'script-text-outline',
    sort_order: 4,
  },
  {
    id: '11111111-1111-1111-1111-111111111105',
    name_am: 'ተዝኪያ እና አደብ',
    name_ar: 'التزكية والآداب',
    name_en: 'Tazkiyah & Adab',
    parent_id: null,
    icon: 'heart-outline',
    sort_order: 5,
  },
  {
    id: '11111111-1111-1111-1111-111111111106',
    name_am: 'ኹጥባ',
    name_ar: 'الخطبة',
    name_en: 'Khutbah',
    parent_id: null,
    icon: 'microphone-variant',
    sort_order: 6,
  },
  {
    id: '11111111-1111-1111-1111-111111111107',
    name_am: 'ሙሐደራ እና ነሲሐ',
    name_ar: 'المحاضرة والنصيحة',
    name_en: 'Muhadara & Nasiha',
    parent_id: null,
    icon: 'account-voice',
    sort_order: 7,
  },
  {
    id: '11111111-1111-1111-1111-111111111108',
    name_am: 'ነህው እና ሶርፍ',
    name_ar: 'النحو والصرف',
    name_en: 'Nahw & Sarf',
    parent_id: null,
    icon: 'translate',
    sort_order: 8,
  },
  {
    id: '11111111-1111-1111-1111-111111111109',
    name_am: 'ፊቅህ እና ጥያቄና መልስ',
    name_ar: 'الفقه والفتاوى',
    name_en: 'Fiqh & Q&A',
    parent_id: null,
    icon: 'help-circle-outline',
    sort_order: 9,
  },
];

// All extracted series & lessons from importedCatalog.json (16 series, 949 lessons)
export const MOCK_SERIES = importedCatalog.series;
export const MOCK_LESSONS = importedCatalog.lessons;

export const MOCK_NEWS = [
  {
    id: 'news-channel-info',
    title: 'የኪታብ ሪከርዶች ስብስብ (በሸይኽ አቡ ኒብራስ)',
    body: 'ሁሉም የሸይኽ አቡ ኒብራስ ሙስጦፋ ተከታታይ ኪታቦች፣ ሙሐደራዎች እና የእሁድ ጥያቄና መልሶች (t.me/AbuNibrase_and_Namuse)። ለአስተያየት፡ @Abdelah1357',
    pinned: true,
    published_at: '2026-12-15T00:00:00Z',
  },
];

export const MOCK_FATWAS = [];
export const MOCK_SCHEDULE = [];
