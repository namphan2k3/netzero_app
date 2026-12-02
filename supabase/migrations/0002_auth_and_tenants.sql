-- ============================================================================
-- Migration 0002: Auth Profiles, Companies, Multi-Tenant Memberships & OTPs
-- ============================================================================

-- Admin CMS Profiles (mapped from legacy `users`)
CREATE TABLE IF NOT EXISTS cic_netzero.admin_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE NULL,
  legacy_id INTEGER UNIQUE NULL,
  username TEXT NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone_number TEXT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'staff', 'user')),
  avatar_url TEXT NULL,
  intro TEXT NULL,
  status SMALLINT NOT NULL DEFAULT 1 CHECK (status IN (0, 1)),
  session_revoked_at TIMESTAMPTZ NULL,
  deleted_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_profiles_role_status
  ON cic_netzero.admin_profiles (role, status) WHERE deleted_at IS NULL;

-- SaaS Customer Profiles (mapped & cleaned from legacy `customers`)
CREATE TABLE IF NOT EXISTS cic_netzero.customer_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE NULL,
  legacy_id INTEGER UNIQUE NULL,
  parent_customer_id UUID NULL REFERENCES cic_netzero.customer_profiles(id) ON DELETE SET NULL,
  username TEXT NULL,
  full_name TEXT NULL,
  last_name TEXT NULL,
  email TEXT NOT NULL UNIQUE,
  phone_number TEXT NULL,
  address TEXT NULL,
  gender SMALLINT NULL,
  birth_date TEXT NULL,
  avatar_url TEXT NULL,
  company_name TEXT NULL,
  company_field TEXT NULL,
  company_quota INTEGER NOT NULL DEFAULT 1 CHECK (company_quota >= 0),
  role SMALLINT NOT NULL DEFAULT 1,
  oauth_provider TEXT NULL,
  oauth_provider_id TEXT NULL,
  google_id TEXT NULL,
  facebook_id TEXT NULL,
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  status SMALLINT NOT NULL DEFAULT 0 CHECK (status IN (0, 1, 2)),
  last_login_at TIMESTAMPTZ NULL,
  session_revoked_at TIMESTAMPTZ NULL,
  deleted_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_customer_profiles_parent
  ON cic_netzero.customer_profiles (parent_customer_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_customer_profiles_status
  ON cic_netzero.customer_profiles (status) WHERE deleted_at IS NULL;

-- OTP tokens (separated cleanly from customer_profiles)
CREATE TABLE IF NOT EXISTS cic_netzero.customer_otps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES cic_netzero.customer_profiles(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('activate', 'reset_password')),
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ NULL,
  attempts SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_customer_otps_lookup
  ON cic_netzero.customer_otps (email, purpose, expires_at DESC) WHERE consumed_at IS NULL;

-- Companies / Facilities (mapped from legacy `companies`)
CREATE TABLE IF NOT EXISTS cic_netzero.companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE NULL,
  name TEXT NOT NULL,
  logo_url TEXT NULL,
  detail TEXT NULL,
  business_field TEXT NULL,
  address TEXT NULL,
  email TEXT NULL,
  phone_number TEXT NULL,
  fax TEXT NULL,
  status SMALLINT NOT NULL DEFAULT 1 CHECK (status IN (0, 1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_companies_status
  ON cic_netzero.companies (status, created_at DESC);

-- Multi-tenant Company Memberships with all 5 real permission flags (from `customer_companies`)
CREATE TABLE IF NOT EXISTS cic_netzero.company_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE NULL,
  customer_id UUID NOT NULL REFERENCES cic_netzero.customer_profiles(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES cic_netzero.companies(id) ON DELETE CASCADE,
  can_view BOOLEAN NOT NULL DEFAULT TRUE,
  can_add BOOLEAN NOT NULL DEFAULT FALSE,
  can_edit BOOLEAN NOT NULL DEFAULT FALSE,
  can_delete BOOLEAN NOT NULL DEFAULT FALSE,
  can_export BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (customer_id, company_id)
);

CREATE INDEX IF NOT EXISTS idx_company_memberships_company
  ON cic_netzero.company_memberships (company_id);

-- Triggers: updated_at + audit_logs
CREATE TRIGGER trg_admin_profiles_updated_at
  BEFORE UPDATE ON cic_netzero.admin_profiles
  FOR EACH ROW EXECUTE FUNCTION cic_netzero.set_updated_at();
CREATE TRIGGER trg_admin_profiles_audit
  AFTER INSERT OR UPDATE OR DELETE ON cic_netzero.admin_profiles
  FOR EACH ROW EXECUTE FUNCTION cic_netzero.log_audit_event();

CREATE TRIGGER trg_customer_profiles_updated_at
  BEFORE UPDATE ON cic_netzero.customer_profiles
  FOR EACH ROW EXECUTE FUNCTION cic_netzero.set_updated_at();
CREATE TRIGGER trg_customer_profiles_audit
  AFTER INSERT OR UPDATE OR DELETE ON cic_netzero.customer_profiles
  FOR EACH ROW EXECUTE FUNCTION cic_netzero.log_audit_event();

CREATE TRIGGER trg_companies_updated_at
  BEFORE UPDATE ON cic_netzero.companies
  FOR EACH ROW EXECUTE FUNCTION cic_netzero.set_updated_at();
CREATE TRIGGER trg_companies_audit
  AFTER INSERT OR UPDATE OR DELETE ON cic_netzero.companies
  FOR EACH ROW EXECUTE FUNCTION cic_netzero.log_audit_event();

CREATE TRIGGER trg_company_memberships_updated_at
  BEFORE UPDATE ON cic_netzero.company_memberships
  FOR EACH ROW EXECUTE FUNCTION cic_netzero.set_updated_at();
CREATE TRIGGER trg_company_memberships_audit
  AFTER INSERT OR UPDATE OR DELETE ON cic_netzero.company_memberships
  FOR EACH ROW EXECUTE FUNCTION cic_netzero.log_audit_event();
