-- ============================================================================
-- Migration 0008: Widen NUMERIC(18,6) -> NUMERIC(28,6) for large historical
-- GHG emission records and add 'process_steel' detail_kind support.
-- ============================================================================

ALTER TABLE cic_netzero.emission_records
  ALTER COLUMN amount TYPE NUMERIC(28, 6),
  ALTER COLUMN heat TYPE NUMERIC(28, 6),
  ALTER COLUMN co2 TYPE NUMERIC(28, 6),
  ALTER COLUMN ch4 TYPE NUMERIC(28, 6),
  ALTER COLUMN n2o TYPE NUMERIC(28, 6),
  ALTER COLUMN result TYPE NUMERIC(28, 6);

ALTER TABLE cic_netzero.emission_detail_items
  ALTER COLUMN total TYPE NUMERIC(28, 6);

ALTER TABLE cic_netzero.emission_steel_items
  ALTER COLUMN amount TYPE NUMERIC(28, 6),
  ALTER COLUMN total TYPE NUMERIC(28, 6);

ALTER TABLE cic_netzero.emission_detail_items
  DROP CONSTRAINT IF EXISTS emission_detail_items_detail_kind_check;

ALTER TABLE cic_netzero.emission_detail_items
  ADD CONSTRAINT emission_detail_items_detail_kind_check CHECK (
    detail_kind IN (
      'leak_mcl',
      'leak_pccc',
      'leak_xlnt',
      'process_cement',
      'process_steel',
      'process_coal',
      'steam',
      'other'
    )
  );
