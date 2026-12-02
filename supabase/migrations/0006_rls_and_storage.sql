-- ============================================================================
-- Migration 0006: Row Level Security (100% of Tables) & Storage Buckets
-- Default-deny posture: Server-side service_role executes authorized queries
-- after Tenant Guard / Admin Role Guard; public/anon gets minimal read only.
-- ============================================================================

-- Enable RLS on EVERY table in cic_netzero (100% coverage)
ALTER TABLE cic_netzero._migrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE cic_netzero.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE cic_netzero.system_error_logs ENABLE ROW LEVEL SECURITY;

ALTER TABLE cic_netzero.admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE cic_netzero.customer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE cic_netzero.customer_otps ENABLE ROW LEVEL SECURITY;
ALTER TABLE cic_netzero.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE cic_netzero.company_memberships ENABLE ROW LEVEL SECURITY;

ALTER TABLE cic_netzero.scopes ENABLE ROW LEVEL SECURITY;
ALTER TABLE cic_netzero.emissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE cic_netzero.gases ENABLE ROW LEVEL SECURITY;
ALTER TABLE cic_netzero.fuels ENABLE ROW LEVEL SECURITY;
ALTER TABLE cic_netzero.processes ENABLE ROW LEVEL SECURITY;
ALTER TABLE cic_netzero.factors ENABLE ROW LEVEL SECURITY;
ALTER TABLE cic_netzero.leakages ENABLE ROW LEVEL SECURITY;
ALTER TABLE cic_netzero.steels ENABLE ROW LEVEL SECURITY;
ALTER TABLE cic_netzero.green_trees ENABLE ROW LEVEL SECURITY;
ALTER TABLE cic_netzero.annuals ENABLE ROW LEVEL SECURITY;

ALTER TABLE cic_netzero.emission_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE cic_netzero.emission_detail_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE cic_netzero.emission_steel_items ENABLE ROW LEVEL SECURITY;

ALTER TABLE cic_netzero.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE cic_netzero.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE cic_netzero.customer_article_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE cic_netzero.banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE cic_netzero.pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE cic_netzero.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE cic_netzero.seo_redirects ENABLE ROW LEVEL SECURITY;
ALTER TABLE cic_netzero.media_assets ENABLE ROW LEVEL SECURITY;

-- Service Role full access policies (Next.js server-only repositories)
DO $$
DECLARE
  v_tbl TEXT;
BEGIN
  FOREACH v_tbl IN ARRAY ARRAY[
    '_migrations', 'audit_logs', 'system_error_logs',
    'admin_profiles', 'customer_profiles', 'customer_otps', 'companies', 'company_memberships',
    'scopes', 'emissions', 'gases', 'fuels', 'processes', 'factors',
    'leakages', 'steels', 'green_trees', 'annuals',
    'emission_records', 'emission_detail_items', 'emission_steel_items',
    'categories', 'articles', 'customer_article_reads', 'banners',
    'pages', 'site_settings', 'seo_redirects', 'media_assets'
  ]
  LOOP
    EXECUTE format(
      'DROP POLICY IF EXISTS service_role_all ON cic_netzero.%I',
      v_tbl
    );
    EXECUTE format(
      'CREATE POLICY service_role_all ON cic_netzero.%I FOR ALL TO service_role USING (true) WITH CHECK (true)',
      v_tbl
    );
  END LOOP;
END;
$$;

-- Read-only policies for published CMS content & active GHG reference factors (authenticated)
CREATE POLICY authenticated_read_published_articles
  ON cic_netzero.articles
  FOR SELECT TO authenticated
  USING (status = 1 AND deleted_at IS NULL);

CREATE POLICY authenticated_read_active_banners
  ON cic_netzero.banners
  FOR SELECT TO authenticated
  USING (status = 1);

CREATE POLICY authenticated_read_published_pages
  ON cic_netzero.pages
  FOR SELECT TO authenticated
  USING (status = 1 AND deleted_at IS NULL);

CREATE POLICY authenticated_read_site_settings
  ON cic_netzero.site_settings
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY authenticated_read_active_scopes
  ON cic_netzero.scopes
  FOR SELECT TO authenticated
  USING (status = 1);

CREATE POLICY authenticated_read_active_emissions
  ON cic_netzero.emissions
  FOR SELECT TO authenticated
  USING (status = 1);

CREATE POLICY authenticated_read_active_gases
  ON cic_netzero.gases
  FOR SELECT TO authenticated
  USING (status = 1);

CREATE POLICY authenticated_read_active_fuels
  ON cic_netzero.fuels
  FOR SELECT TO authenticated
  USING (status = 1);

CREATE POLICY authenticated_read_processes
  ON cic_netzero.processes
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY authenticated_read_active_factors
  ON cic_netzero.factors
  FOR SELECT TO authenticated
  USING (status = 1);

CREATE POLICY authenticated_read_active_leakages
  ON cic_netzero.leakages
  FOR SELECT TO authenticated
  USING (status = 1);

CREATE POLICY authenticated_read_active_steels
  ON cic_netzero.steels
  FOR SELECT TO authenticated
  USING (status = 1);

CREATE POLICY authenticated_read_active_green_trees
  ON cic_netzero.green_trees
  FOR SELECT TO authenticated
  USING (status = 1);

CREATE POLICY authenticated_read_annuals
  ON cic_netzero.annuals
  FOR SELECT TO authenticated
  USING (true);

-- Storage Buckets provisioning (safe idempotent block for Supabase Cloud & Self-Host)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'storage' AND table_name = 'buckets') THEN
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'cic-netzero-public',
      'cic-netzero-public',
      true,
      5242880,
      ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
    )
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'cic-netzero-private-docs',
      'cic-netzero-private-docs',
      false,
      5242880,
      ARRAY[
        'image/jpeg',
        'image/png',
        'image/webp',
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      ]
    )
    ON CONFLICT (id) DO NOTHING;
  END IF;
END;
$$;
