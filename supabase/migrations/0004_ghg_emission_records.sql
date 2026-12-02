-- ============================================================================
-- Migration 0004: Core GHG Emission Records, Normalized Detail Items & Steels
-- ============================================================================

-- Emission Records (mapped from legacy `sources`)
CREATE TABLE IF NOT EXISTS cic_netzero.emission_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE NULL,
  name TEXT NULL,
  customer_id UUID NULL REFERENCES cic_netzero.customer_profiles(id) ON DELETE SET NULL,
  company_id UUID NULL REFERENCES cic_netzero.companies(id) ON DELETE SET NULL,
  scope_id UUID NULL REFERENCES cic_netzero.scopes(id) ON DELETE SET NULL,
  emission_id UUID NULL REFERENCES cic_netzero.emissions(id) ON DELETE SET NULL,
  fuel_id UUID NULL REFERENCES cic_netzero.fuels(id) ON DELETE SET NULL,
  gas_id UUID NULL REFERENCES cic_netzero.gases(id) ON DELETE SET NULL,
  gwp_id UUID NULL REFERENCES cic_netzero.gases(id) ON DELETE SET NULL,
  process_id UUID NULL REFERENCES cic_netzero.processes(id) ON DELETE SET NULL,
  annual_id UUID NULL REFERENCES cic_netzero.annuals(id) ON DELETE SET NULL,
  source_label TEXT NULL,
  amount NUMERIC(18, 6) NULL,
  unit TEXT NULL,
  heat NUMERIC(18, 6) NULL,
  use_default BOOLEAN NOT NULL DEFAULT FALSE,
  start_date DATE NULL,
  end_date DATE NULL,
  note TEXT NULL,
  document_path TEXT NULL,
  co2 NUMERIC(18, 6) NULL,
  ch4 NUMERIC(18, 6) NULL,
  n2o NUMERIC(18, 6) NULL,
  result NUMERIC(18, 6) NOT NULL DEFAULT 0,
  status SMALLINT NOT NULL DEFAULT 1 CHECK (status IN (0, 1)),
  tree_age INTEGER NULL,
  tree_name TEXT NULL,
  tree_type TEXT NULL,
  tree_growth TEXT NULL,
  deleted_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_emission_records_company_period
  ON cic_netzero.emission_records (company_id, status, end_date)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_emission_records_company_scope_period
  ON cic_netzero.emission_records (company_id, scope_id, end_date)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_emission_records_customer_created
  ON cic_netzero.emission_records (customer_id, created_at DESC)
  WHERE deleted_at IS NULL;

-- Normalized Emission Detail Items (replaces 45-column varchar `source_values`)
CREATE TABLE IF NOT EXISTS cic_netzero.emission_detail_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE NULL,
  record_id UUID NOT NULL REFERENCES cic_netzero.emission_records(id) ON DELETE CASCADE,
  detail_kind TEXT NOT NULL CHECK (
    detail_kind IN (
      'leak_mcl',
      'leak_pccc',
      'leak_xlnt',
      'process_cement',
      'process_coal',
      'steam',
      'other'
    )
  ),
  payload JSONB NOT NULL DEFAULT '{}'::JSONB,
  total NUMERIC(18, 6) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_emission_detail_items_record
  ON cic_netzero.emission_detail_items (record_id);
CREATE INDEX IF NOT EXISTS idx_emission_detail_items_kind
  ON cic_netzero.emission_detail_items (detail_kind);

-- Steel Production Detail Items (mapped from legacy `source_steels`)
CREATE TABLE IF NOT EXISTS cic_netzero.emission_steel_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE NULL,
  record_id UUID NOT NULL REFERENCES cic_netzero.emission_records(id) ON DELETE CASCADE,
  steel_id UUID NULL REFERENCES cic_netzero.steels(id) ON DELETE SET NULL,
  amount NUMERIC(18, 6) NOT NULL DEFAULT 0,
  total NUMERIC(18, 6) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_emission_steel_items_record
  ON cic_netzero.emission_steel_items (record_id);

-- Triggers
CREATE TRIGGER trg_emission_records_updated_at
  BEFORE UPDATE ON cic_netzero.emission_records
  FOR EACH ROW EXECUTE FUNCTION cic_netzero.set_updated_at();
CREATE TRIGGER trg_emission_records_audit
  AFTER INSERT OR UPDATE OR DELETE ON cic_netzero.emission_records
  FOR EACH ROW EXECUTE FUNCTION cic_netzero.log_audit_event();

CREATE TRIGGER trg_emission_detail_items_updated_at
  BEFORE UPDATE ON cic_netzero.emission_detail_items
  FOR EACH ROW EXECUTE FUNCTION cic_netzero.set_updated_at();
CREATE TRIGGER trg_emission_detail_items_audit
  AFTER INSERT OR UPDATE OR DELETE ON cic_netzero.emission_detail_items
  FOR EACH ROW EXECUTE FUNCTION cic_netzero.log_audit_event();

CREATE TRIGGER trg_emission_steel_items_updated_at
  BEFORE UPDATE ON cic_netzero.emission_steel_items
  FOR EACH ROW EXECUTE FUNCTION cic_netzero.set_updated_at();
CREATE TRIGGER trg_emission_steel_items_audit
  AFTER INSERT OR UPDATE OR DELETE ON cic_netzero.emission_steel_items
  FOR EACH ROW EXECUTE FUNCTION cic_netzero.log_audit_event();
