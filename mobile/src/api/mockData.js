import importedCatalog from './importedCatalog.json';

// Pure live Hugging Face dataset catalog (Sheikh Abu Nibras Mustofa — t.me/abdelahyimer)
export const CHANNEL_INFO = {
  title_am: 'የኪታብ ሪከርዶች ስብስብ — በሸይኽ አቡ ኒብራስ ሙስጦፋ',
  speaker_am: 'ሸይኽ አቡ ኒብራስ ሙስጦፋ',
  speaker_ar: 'الشيخ أبو نبراس مصطفى بن عبد الله',
  archiveUrl: 'https://t.me/abdelahyimer',
  hfRepoUrl: 'https://huggingface.co/datasets/ahmedSualih/abunibras-audio',
};

export const MOCK_CATEGORIES = [
  {
    id: '11111111-1111-1111-1111-111111111101',
    name_am: 'አቂዳ',
    name_ar: 'العقيدة',
    name_en: 'Aqeedah',
    parent_id: null,
    icon: 'star-crescent',
    sort_order: 1,
  },
  {
    id: '11111111-1111-1111-1111-111111111104',
    name_am: 'ሐዲስ',
    name_ar: 'الحديث',
    name_en: 'Hadith',
    parent_id: null,
    icon: 'script-text-outline',
    sort_order: 2,
  },
  {
    id: '11111111-1111-1111-1111-111111111108',
    name_am: 'ነህው',
    name_ar: 'النحو',
    name_en: 'Nahw',
    parent_id: null,
    icon: 'fountain-pen-tip',
    sort_order: 3,
  },
  {
    id: '11111111-1111-1111-1111-111111111102',
    name_am: 'መንሀጅ',
    name_ar: 'المنهج',
    name_en: 'Manhaj',
    parent_id: null,
    icon: 'compass-rose',
    sort_order: 4,
  },
  {
    id: '11111111-1111-1111-1111-111111111109',
    name_am: 'ፊቅህ',
    name_ar: 'الفقه',
    name_en: 'Fiqh',
    parent_id: null,
    icon: 'scale-balance',
    sort_order: 5,
  },
  {
    id: '11111111-1111-1111-1111-111111111110',
    name_am: 'ሶርፍ',
    name_ar: 'الصرف',
    name_en: 'Sarf',
    parent_id: null,
    icon: 'book-alphabet',
    sort_order: 6,
  },
  {
    id: '11111111-1111-1111-1111-111111111103',
    name_am: 'ተፍሲር እና ሲራ',
    name_ar: 'التفسير والسيرة',
    name_en: 'Tafsir & Seerah',
    parent_id: null,
    icon: 'book-open-page-variant',
    sort_order: 7,
  },
  {
    id: '11111111-1111-1111-1111-111111111105',
    name_am: 'ተዝኪያ እና አደብ',
    name_ar: 'التزكية والآداب',
    name_en: 'Tazkiyah & Adab',
    parent_id: null,
    icon: 'flower-tulip-outline',
    sort_order: 8,
  },
];

export const MOCK_SERIES = importedCatalog.series;
export const MOCK_LESSONS = importedCatalog.lessons;
export const MOCK_PDFS = importedCatalog.pdfs || [];
