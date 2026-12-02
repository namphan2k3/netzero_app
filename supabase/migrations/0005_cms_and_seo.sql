-- ============================================================================
-- Migration 0005: CMS Content (`contents` + `services`), Read Tracking, SEO & Settings
-- Preserves `services` (guides & terms) and `customer_contents` (read tracking)
-- ============================================================================

-- News Categories
CREATE TABLE IF NOT EXISTS cic_netzero.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE NULL,
  parent_id UUID NULL REFERENCES cic_netzero.categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  intro TEXT NULL,
  summary TEXT NULL,
  image_url TEXT NULL,
  alt TEXT NULL,
  seo_title TEXT NULL,
  seo_description TEXT NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  status SMALLINT NOT NULL DEFAULT 1 CHECK (status IN (0, 1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Unified Articles (News from `contents`, Guides & Terms from `services`)
CREATE TABLE IF NOT EXISTS cic_netzero.articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_source TEXT NOT NULL DEFAULT 'contents' CHECK (legacy_source IN ('contents', 'services')),
  legacy_id INTEGER NULL,
  parent_id UUID NULL REFERENCES cic_netzero.articles(id) ON DELETE SET NULL,
  category_id UUID NULL REFERENCES cic_netzero.categories(id) ON DELETE SET NULL,
  article_type TEXT NOT NULL DEFAULT 'news' CHECK (article_type IN ('news', 'guide', 'term')),
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  image_url TEXT NULL,
  alt TEXT NULL,
  summary TEXT NULL,
  content TEXT NULL,
  external_link TEXT NULL,
  video_url TEXT NULL,
  seo_title TEXT NULL,
  seo_description TEXT NULL,
  view_count INTEGER NOT NULL DEFAULT 0,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  sort INTEGER NOT NULL DEFAULT 0,
  status SMALLINT NOT NULL DEFAULT 1 CHECK (status IN (0, 1)),
  author_admin_id UUID NULL REFERENCES cic_netzero.admin_profiles(id) ON DELETE SET NULL,
  deleted_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (legacy_source, legacy_id)
);

CREATE INDEX IF NOT EXISTS idx_articles_type_status_sort
  ON cic_netzero.articles (article_type, status, sort, created_at DESC)
  WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_articles_slug
  ON cic_netzero.articles (slug);

-- Customer Read History (mapped from active `customer_contents` in BlogController)
CREATE TABLE IF NOT EXISTS cic_netzero.customer_article_reads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE NULL,
  customer_id UUID NOT NULL REFERENCES cic_netzero.customer_profiles(id) ON DELETE CASCADE,
  article_id UUID NOT NULL REFERENCES cic_netzero.articles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (customer_id, article_id)
);

-- Banners
CREATE TABLE IF NOT EXISTS cic_netzero.banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE NULL,
  name TEXT NOT NULL,
  link TEXT NULL,
  image_url TEXT NULL,
  alt TEXT NULL,
  meta TEXT NULL,
  banner_type SMALLINT NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  status SMALLINT NOT NULL DEFAULT 1 CHECK (status IN (0, 1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Static Pages
CREATE TABLE IF NOT EXISTS cic_netzero.pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE NULL,
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  summary TEXT NULL,
  content TEXT NULL,
  seo_title TEXT NULL,
  link TEXT NULL,
  status SMALLINT NOT NULL DEFAULT 1 CHECK (status IN (0, 1)),
  deleted_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Site Settings & Report Export Branding (cleaned from 50-column `page_infos`)
CREATE TABLE IF NOT EXISTS cic_netzero.site_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE NULL,
  site_name TEXT NOT NULL DEFAULT 'CIC NetZero',
  slogan TEXT NULL,
  logo_url TEXT NULL,
  logo_top_url TEXT NULL,
  logo_cic_url TEXT NULL,
  logo_app_url TEXT NULL,
  logo_footer_url TEXT NULL,
  email TEXT NULL,
  phone_number TEXT NULL,
  address TEXT NULL,
  tax_code TEXT NULL,
  copyright_text TEXT NULL,
  social_links JSONB NOT NULL DEFAULT '{}'::JSONB,
  export_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  export_description TEXT NULL,
  export_footer TEXT NULL,
  mail_setup TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- SEO Redirects
CREATE TABLE IF NOT EXISTS cic_netzero.seo_redirects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE NULL,
  source_path TEXT NOT NULL UNIQUE,
  target_path TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  status SMALLINT NOT NULL DEFAULT 1 CHECK (status IN (0, 1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Media Library Assets (replaces empty legacy `file_items`)
CREATE TABLE IF NOT EXISTS cic_netzero.media_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket TEXT NOT NULL,
  object_path TEXT NOT NULL,
  public_url TEXT NULL,
  mime_type TEXT NULL,
  size_bytes BIGINT NULL,
  alt TEXT NULL,
  uploaded_by UUID NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (bucket, object_path)
);

-- Updated_at & Audit Triggers
DO $$
DECLARE
  v_tbl TEXT;
BEGIN
  FOREACH v_tbl IN ARRAY ARRAY[
    'categories', 'articles', 'banners', 'pages', 'site_settings', 'seo_redirects'
  ]
  LOOP
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON cic_netzero.%I FOR EACH ROW EXECUTE FUNCTION cic_netzero.set_updated_at()',
      v_tbl, v_tbl
    );
    EXECUTE format(
      'CREATE TRIGGER trg_%I_audit AFTER INSERT OR UPDATE OR DELETE ON cic_netzero.%I FOR EACH ROW EXECUTE FUNCTION cic_netzero.log_audit_event()',
      v_tbl, v_tbl
    );
  END LOOP;
END;
$$;
