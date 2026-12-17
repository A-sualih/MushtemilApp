-- ============================================================================
-- Islamic Lessons Mobile App (MushtemilApp) - Initial Database Schema
-- Reference: SRS v1.1 Sections 6, 7.1, 7.2, 9
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- Enums / Domain Checks
-- ----------------------------------------------------------------------------
DO $$ BEGIN
    CREATE TYPE content_status AS ENUM ('draft', 'scheduled', 'published');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE admin_role AS ENUM ('admin', 'super_admin');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE admin_status AS ENUM ('active', 'disabled');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- ----------------------------------------------------------------------------
-- 1. Categories (Admin-managed, up to 2 levels)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name_am     text NOT NULL,
    name_ar     text NOT NULL,
    name_en     text NOT NULL,
    parent_id   uuid REFERENCES public.categories(id) ON DELETE RESTRICT,
    icon        text NOT NULL DEFAULT 'book-open-variant',
    sort_order  integer NOT NULL DEFAULT 0,
    active      boolean NOT NULL DEFAULT true,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT categories_no_self_parent CHECK (parent_id IS DISTINCT FROM id)
);

CREATE INDEX IF NOT EXISTS idx_categories_parent_sort
    ON public.categories (parent_id, sort_order) WHERE active = true;

-- Enforce max 2 category levels (FR-APP-17)
CREATE OR REPLACE FUNCTION public.enforce_category_max_depth()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    parent_parent uuid;
BEGIN
    IF NEW.parent_id IS NOT NULL THEN
        SELECT parent_id INTO parent_parent
        FROM public.categories
        WHERE id = NEW.parent_id;

        IF parent_parent IS NOT NULL THEN
            RAISE EXCEPTION 'Categories support at most two levels (parent -> subcategory).';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_categories_max_depth ON public.categories;
CREATE TRIGGER trg_categories_max_depth
    BEFORE INSERT OR UPDATE OF parent_id ON public.categories
    FOR EACH ROW
    EXECUTE FUNCTION public.enforce_category_max_depth();

-- ----------------------------------------------------------------------------
-- 2. Series
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.series (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    title_am      text NOT NULL,
    title_ar      text NOT NULL,
    category_id   uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
    author        text NOT NULL DEFAULT '',
    description   text NOT NULL DEFAULT '',
    cover_url     text,
    total_parts   integer NOT NULL DEFAULT 0 CHECK (total_parts >= 0),
    is_completed  boolean NOT NULL DEFAULT false,
    created_at    timestamptz NOT NULL DEFAULT now(),
    updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_series_category ON public.series (category_id);

-- ----------------------------------------------------------------------------
-- 3. Lessons (Series parts or standalone khutbah/muhadara)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.lessons (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    series_id     uuid REFERENCES public.series(id) ON DELETE SET NULL,
    category_id   uuid REFERENCES public.categories(id) ON DELETE RESTRICT,
    part          integer CHECK (part IS NULL OR part > 0),
    title         text NOT NULL,
    audio_url     text NOT NULL,
    duration_sec  integer NOT NULL DEFAULT 0 CHECK (duration_sec >= 0),
    size_mb       numeric(8, 2) NOT NULL DEFAULT 0 CHECK (size_mb >= 0),
    status        content_status NOT NULL DEFAULT 'draft',
    published_at  timestamptz,
    play_count    bigint NOT NULL DEFAULT 0 CHECK (play_count >= 0),
    created_at    timestamptz NOT NULL DEFAULT now(),
    updated_at    timestamptz NOT NULL DEFAULT now()
);

-- Part numbers are unique within a series (Section 7.2 / FR-ADM-13)
CREATE UNIQUE INDEX IF NOT EXISTS idx_lessons_unique_series_part
    ON public.lessons (series_id, part)
    WHERE series_id IS NOT NULL AND part IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_lessons_published
    ON public.lessons (status, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_lessons_category
    ON public.lessons (category_id);

-- Inherit category_id from parent series when omitted (FR-ADM-19)
CREATE OR REPLACE FUNCTION public.inherit_lesson_category()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.category_id IS NULL AND NEW.series_id IS NOT NULL THEN
        SELECT category_id INTO NEW.category_id
        FROM public.series
        WHERE id = NEW.series_id;
    END IF;

    IF NEW.category_id IS NULL THEN
        RAISE EXCEPTION 'Lesson must belong to a category (directly or via its series).';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_lessons_inherit_category ON public.lessons;
CREATE TRIGGER trg_lessons_inherit_category
    BEFORE INSERT OR UPDATE ON public.lessons
    FOR EACH ROW
    EXECUTE FUNCTION public.inherit_lesson_category();

-- Prevent deleting a category that still has series or lessons (FR-ADM-18)
CREATE OR REPLACE FUNCTION public.prevent_category_delete_with_content()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM public.series WHERE category_id = OLD.id)
       OR EXISTS (SELECT 1 FROM public.lessons WHERE category_id = OLD.id)
       OR EXISTS (SELECT 1 FROM public.categories WHERE parent_id = OLD.id) THEN
        RAISE EXCEPTION 'Category still has content or subcategories. Move content before deleting.';
    END IF;
    RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_category_delete ON public.categories;
CREATE TRIGGER trg_prevent_category_delete
    BEFORE DELETE ON public.categories
    FOR EACH ROW
    EXECUTE FUNCTION public.prevent_category_delete_with_content();

-- ----------------------------------------------------------------------------
-- 4. News and Announcements
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.news (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    title         text NOT NULL,
    body          text NOT NULL,
    image_url     text,
    pinned        boolean NOT NULL DEFAULT false,
    expires_at    timestamptz,
    status        content_status NOT NULL DEFAULT 'draft',
    published_at  timestamptz,
    created_at    timestamptz NOT NULL DEFAULT now(),
    updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_news_published
    ON public.news (pinned DESC, published_at DESC)
    WHERE status = 'published';

-- ----------------------------------------------------------------------------
-- 5. Fatwa Categories & Fatwas
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.fatwa_categories (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name_am     text NOT NULL,
    name_ar     text NOT NULL,
    sort_order  integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.fatwas (
    id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    question          text NOT NULL,
    answer_text       text NOT NULL,
    answer_audio_url  text,
    category_id       uuid NOT NULL REFERENCES public.fatwa_categories(id) ON DELETE RESTRICT,
    tags              text[] NOT NULL DEFAULT '{}',
    status            content_status NOT NULL DEFAULT 'draft',
    published_at      timestamptz,
    created_at        timestamptz NOT NULL DEFAULT now(),
    updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_fatwas_published
    ON public.fatwas (category_id, published_at DESC)
    WHERE status = 'published';

-- ----------------------------------------------------------------------------
-- 6. Weekly Schedule Items
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.schedule_items (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    day         text NOT NULL,
    start_time  time NOT NULL,
    end_time    time NOT NULL,
    subject     text NOT NULL,
    location    text NOT NULL DEFAULT '',
    active      boolean NOT NULL DEFAULT true
);

-- ----------------------------------------------------------------------------
-- 7. Admins & Audit Logs
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admins (
    id          uuid PRIMARY KEY,
    name        text NOT NULL,
    email       text NOT NULL UNIQUE,
    role        admin_role NOT NULL DEFAULT 'admin',
    status      admin_status NOT NULL DEFAULT 'active',
    last_login  timestamptz,
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_id    uuid REFERENCES public.admins(id) ON DELETE SET NULL,
    action      text NOT NULL,
    entity      text NOT NULL,
    entity_id   uuid,
    details     jsonb NOT NULL DEFAULT '{}'::jsonb,
    "timestamp" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp
    ON public.audit_logs ("timestamp" DESC);

-- ----------------------------------------------------------------------------
-- 8. Device Tokens (Anonymous FCM registration, no personal data)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.device_tokens (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    fcm_token   text NOT NULL UNIQUE,
    platform    text NOT NULL CHECK (platform IN ('android', 'ios')),
    topics      text[] NOT NULL DEFAULT ARRAY['lessons', 'news', 'fatwa', 'khutbah', 'announcements'],
    last_seen   timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 9. App Configuration (Singleton row)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.app_config (
    id                   integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    min_version          text NOT NULL DEFAULT '1.0.0',
    maintenance_message  text,
    contact_info         jsonb NOT NULL DEFAULT '{}'::jsonb,
    privacy_url          text NOT NULL DEFAULT '',
    updated_at           timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- Anonymous Play Counter RPC (FR-API-09)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.increment_lesson_play_count(p_lesson_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    UPDATE public.lessons
    SET play_count = play_count + 1
    WHERE id = p_lesson_id
      AND status = 'published'
      AND published_at <= now();
END;
$$;

-- ----------------------------------------------------------------------------
-- Role Helper Functions for Row Level Security
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.admins
        WHERE id = auth.uid()
          AND status = 'active'
    );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.admins
        WHERE id = auth.uid()
          AND status = 'active'
          AND role = 'super_admin'
    );
$$;

-- ----------------------------------------------------------------------------
-- Row Level Security (RLS) Policies
-- ----------------------------------------------------------------------------
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.series ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fatwa_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fatwas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.device_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;

-- Public read policies (only published & past published_at)
CREATE POLICY "Public read active categories" ON public.categories
    FOR SELECT USING (active = true OR public.is_active_admin());

CREATE POLICY "Public read series" ON public.series
    FOR SELECT USING (true);

CREATE POLICY "Public read published lessons" ON public.lessons
    FOR SELECT USING (
        (status = 'published' AND published_at <= now())
        OR public.is_active_admin()
    );

CREATE POLICY "Public read published news" ON public.news
    FOR SELECT USING (
        (status = 'published' AND published_at <= now() AND (expires_at IS NULL OR expires_at > now()))
        OR public.is_active_admin()
    );

CREATE POLICY "Public read fatwa categories" ON public.fatwa_categories
    FOR SELECT USING (true);

CREATE POLICY "Public read published fatwas" ON public.fatwas
    FOR SELECT USING (
        (status = 'published' AND published_at <= now())
        OR public.is_active_admin()
    );

CREATE POLICY "Public read active schedule" ON public.schedule_items
    FOR SELECT USING (active = true OR public.is_active_admin());

CREATE POLICY "Public read app config" ON public.app_config
    FOR SELECT USING (true);

-- Admin write policies
CREATE POLICY "Admin manage categories" ON public.categories
    FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

CREATE POLICY "Admin manage series" ON public.series
    FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

CREATE POLICY "Admin manage lessons" ON public.lessons
    FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

CREATE POLICY "Admin manage news" ON public.news
    FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

CREATE POLICY "Admin manage fatwa categories" ON public.fatwa_categories
    FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

CREATE POLICY "Admin manage fatwas" ON public.fatwas
    FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

CREATE POLICY "Admin manage schedule" ON public.schedule_items
    FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

-- Super Admin policies
CREATE POLICY "Admins read self or super admin reads all" ON public.admins
    FOR SELECT USING (id = auth.uid() OR public.is_super_admin());

CREATE POLICY "Super admin manage admins" ON public.admins
    FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

CREATE POLICY "Admin insert audit log" ON public.audit_logs
    FOR INSERT WITH CHECK (public.is_active_admin());

CREATE POLICY "Super admin read audit logs" ON public.audit_logs
    FOR SELECT USING (public.is_super_admin());

CREATE POLICY "Super admin update app config" ON public.app_config
    FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

-- Anonymous device token registration (insert/update own token)
CREATE POLICY "Public register device token" ON public.device_tokens
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Admin read device tokens" ON public.device_tokens
    FOR SELECT USING (public.is_active_admin());
