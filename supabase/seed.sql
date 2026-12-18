-- ============================================================================
-- Seed Data: Categories (SRS v1.1 Section 7.3) & Channel Metadata
-- Real Series & Lessons are in supabase/seed_abunibras.sql (from t.me/AbuNibrase_and_Namuse)
-- ============================================================================

INSERT INTO public.categories (id, name_am, name_ar, name_en, icon, sort_order, active)
VALUES
    ('11111111-1111-1111-1111-111111111101', 'አቂዳ', 'العقيدة', 'Aqeedah', 'book-open-page-variant', 1, true),
    ('11111111-1111-1111-1111-111111111102', 'መንሀጅ', 'المنهج', 'Manhaj', 'compass-outline', 2, true),
    ('11111111-1111-1111-1111-111111111103', 'ተፍሲር እና ሲራ', 'التفسير والسيرة', 'Tafsir & Seerah', 'book-open-variant', 3, true),
    ('11111111-1111-1111-1111-111111111104', 'ሐዲስ', 'الحديث', 'Hadith', 'script-text-outline', 4, true),
    ('11111111-1111-1111-1111-111111111105', 'ተዝኪያ እና አደብ', 'التزكية والآداب', 'Tazkiyah & Adab', 'heart-outline', 5, true),
    ('11111111-1111-1111-1111-111111111106', 'ኹጥባ', 'الخطبة', 'Khutbah', 'microphone-variant', 6, true),
    ('11111111-1111-1111-1111-111111111107', 'ሙሐደራ እና ነሲሐ', 'المحاضرة والنصيحة', 'Muhadara & Nasiha', 'account-voice', 7, true),
    ('11111111-1111-1111-1111-111111111108', 'ነህው', 'النحو', 'Nahw', 'translate', 8, true),
    ('11111111-1111-1111-1111-111111111110', 'ሶርፍ', 'الصرف', 'Sarf', 'alphabetical-variant', 9, true),
    ('11111111-1111-1111-1111-111111111109', 'ፊቅህ እና ጥያቄና መልስ', 'الفقه والفتاوى', 'Fiqh & Q&A', 'help-circle-outline', 10, true)
ON CONFLICT (id) DO UPDATE SET
    name_am = EXCLUDED.name_am,
    name_ar = EXCLUDED.name_ar,
    name_en = EXCLUDED.name_en;

INSERT INTO public.fatwa_categories (id, name_am, name_ar, sort_order)
VALUES
    ('22222222-2222-2222-2222-222222222201', 'አቂዳ', 'العقيدة', 1),
    ('22222222-2222-2222-2222-222222222202', 'ኢባዳ (ጾም፣ ሶላት፣ ዘካ)', 'العبادات', 2),
    ('22222222-2222-2222-2222-222222222203', 'ቤተሰብ እና ጋብቻ', 'الأسرة والنكاح', 3),
    ('22222222-2222-2222-2222-222222222204', 'ግብይት እና ሥራ', 'المعاملات', 4)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.app_config (id, min_version, maintenance_message, contact_info, privacy_url)
VALUES (
    1,
    '1.0.0',
    NULL,
    '{"channel": "https://t.me/AbuNibrase_and_Namuse", "archive_channel": "https://t.me/abdelahyimer", "telegram": "@Abdelah1357"}'::jsonb,
    'https://example.org/privacy'
)
ON CONFLICT (id) DO UPDATE SET contact_info = EXCLUDED.contact_info;
