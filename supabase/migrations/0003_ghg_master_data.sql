-- ============================================================================
-- Migration 0003: 10 GHG Master Data & Emission Factor Tables
-- Uses NUMERIC(18,6) for exact scientific factor precision (no float drift)
-- ============================================================================

-- 1. Scopes (Scope 1, 2, 3, Green Trees & child categories)
CREATE TABLE IF NOT EXISTS cic_netzero.scopes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE NULL,
  parent_id UUID NULL REFERENCES cic_netzero.scopes(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT NULL,
  note TEXT NULL,
  image_url TEXT NULL,
  scope_type TEXT NULL,
  emission_legacy_id INTEGER NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  status SMALLINT NOT NULL DEFAULT 1 CHECK (status IN (0, 1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_scopes_parent_sort
  ON cic_netzero.scopes (parent_id, sort);
CREATE INDEX IF NOT EXISTS idx_scopes_slug
  ON cic_netzero.scopes (slug);

-- 2. Emissions (Emission source types & sub-categories)
CREATE TABLE IF NOT EXISTS cic_netzero.emissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE NULL,
  parent_id UUID NULL REFERENCES cic_netzero.emissions(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  value NUMERIC(18, 6) NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  sort INTEGER NOT NULL DEFAULT 0,
  status SMALLINT NOT NULL DEFAULT 1 CHECK (status IN (0, 1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_emissions_parent_sort
  ON cic_netzero.emissions (parent_id, sort);
CREATE INDEX IF NOT EXISTS idx_emissions_slug
  ON cic_netzero.emissions (slug);

-- 3. Gases & GWP Editions (AR5, AR6 and child GHG gases)
CREATE TABLE IF NOT EXISTS cic_netzero.gases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE NULL,
  parent_id UUID NULL REFERENCES cic_netzero.gases(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  value NUMERIC(18, 6) NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  sort INTEGER NOT NULL DEFAULT 0,
  status SMALLINT NOT NULL DEFAULT 1 CHECK (status IN (0, 1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gases_parent_sort
  ON cic_netzero.gases (parent_id, sort);

-- 4. Fuels (renamed cleanly from legacy `fueles`)
CREATE TABLE IF NOT EXISTS cic_netzero.fuels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE NULL,
  name TEXT NOT NULL,
  unit TEXT NULL,
  value NUMERIC(18, 6) NULL,
  value_million NUMERIC(18, 6) NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  status SMALLINT NOT NULL DEFAULT 1 CHECK (status IN (0, 1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_fuels_status_sort
  ON cic_netzero.fuels (status, sort);

-- 5. Industrial Processes (Cement, Steel, Coal mining)
CREATE TABLE IF NOT EXISTS cic_netzero.processes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  value NUMERIC(18, 6) NULL,
  process_type SMALLINT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_processes_slug
  ON cic_netzero.processes (slug);

-- 6. Emission Factors (mapped by emission_id, fuel_id, process_id)
CREATE TABLE IF NOT EXISTS cic_netzero.factors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE NULL,
  emission_id UUID NULL REFERENCES cic_netzero.emissions(id) ON DELETE SET NULL,
  fuel_id UUID NULL REFERENCES cic_netzero.fuels(id) ON DELETE SET NULL,
  process_id UUID NULL REFERENCES cic_netzero.processes(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  value NUMERIC(18, 6) NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  status SMALLINT NOT NULL DEFAULT 1 CHECK (status IN (0, 1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_factors_lookup
  ON cic_netzero.factors (emission_id, fuel_id, process_id);

-- 7. Leakage Coefficients (MCL, PCCC, XLNT BO & MCF)
CREATE TABLE IF NOT EXISTS cic_netzero.leakages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE NULL,
  emission_id UUID NULL REFERENCES cic_netzero.emissions(id) ON DELETE SET NULL,
  gas_id UUID NULL REFERENCES cic_netzero.gases(id) ON DELETE SET NULL,
  new_rate NUMERIC(18, 6) NULL,
  available_rate NUMERIC(18, 6) NULL,
  disposal_rate NUMERIC(18, 6) NULL,
  bo NUMERIC(18, 6) NULL,
  mcf NUMERIC(18, 6) NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  status SMALLINT NOT NULL DEFAULT 1 CHECK (status IN (0, 1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_leakages_emission_gas
  ON cic_netzero.leakages (emission_id, gas_id);

-- 8. Steel Production Factors (parent/child process steps)
CREATE TABLE IF NOT EXISTS cic_netzero.steels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE NULL,
  parent_id UUID NULL REFERENCES cic_netzero.steels(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  unit TEXT NULL,
  step TEXT NULL,
  value NUMERIC(18, 6) NULL,
  co2_factor NUMERIC(18, 6) NULL,
  ch4_factor NUMERIC(18, 6) NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  sort INTEGER NOT NULL DEFAULT 0,
  status SMALLINT NOT NULL DEFAULT 1 CHECK (status IN (0, 1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_steels_parent_sort
  ON cic_netzero.steels (parent_id, sort);

-- 9. Green Tree CO2 Absorption Table (HW_S/M/F, C_S/M/F by tree age)
CREATE TABLE IF NOT EXISTS cic_netzero.green_trees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE NULL,
  age_label TEXT NOT NULL,
  hw_s NUMERIC(18, 6) NULL,
  hw_m NUMERIC(18, 6) NULL,
  hw_f NUMERIC(18, 6) NULL,
  c_s NUMERIC(18, 6) NULL,
  c_m NUMERIC(18, 6) NULL,
  c_f NUMERIC(18, 6) NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  status SMALLINT NOT NULL DEFAULT 1 CHECK (status IN (0, 1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_green_trees_age
  ON cic_netzero.green_trees (age_label);

-- 10. Annual Grid Electricity Factors
CREATE TABLE IF NOT EXISTS cic_netzero.annuals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE NULL,
  year INTEGER NOT NULL UNIQUE,
  value NUMERIC(18, 6) NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Updated_at & Audit Triggers for all 10 Master Tables
DO $$
DECLARE
  v_tbl TEXT;
BEGIN
  FOREACH v_tbl IN ARRAY ARRAY[
    'scopes', 'emissions', 'gases', 'fuels', 'processes',
    'factors', 'leakages', 'steels', 'green_trees', 'annuals'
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
