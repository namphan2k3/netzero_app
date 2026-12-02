-- ============================================================================
-- Migration 0007: Atomic Batch RPCs & Dashboard Aggregation RPCs
-- All functions strictly bind `SET search_path = cic_netzero, public`
-- ============================================================================

-- 1. Atomic Batch Insert for Emission Records + Detail Items + Steel Items
CREATE OR REPLACE FUNCTION cic_netzero.create_emission_batch(p_records JSONB)
RETURNS SETOF UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = cic_netzero, public
AS $$
DECLARE
  v_item JSONB;
  v_detail JSONB;
  v_steel JSONB;
  v_record_id UUID;
BEGIN
  IF p_records IS NULL OR jsonb_typeof(p_records) <> 'array' THEN
    RAISE EXCEPTION 'p_records must be a JSON array';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_records)
  LOOP
    v_record_id := COALESCE(NULLIF(v_item ->> 'id', '')::UUID, gen_random_uuid());

    INSERT INTO cic_netzero.emission_records (
      id, name, customer_id, company_id, scope_id, emission_id, fuel_id,
      gas_id, gwp_id, process_id, annual_id, source_label,
      amount, unit, heat, use_default, start_date, end_date,
      note, document_path, co2, ch4, n2o, result, status,
      tree_age, tree_name, tree_type, tree_growth
    )
    VALUES (
      v_record_id,
      v_item ->> 'name',
      NULLIF(v_item ->> 'customer_id', '')::UUID,
      NULLIF(v_item ->> 'company_id', '')::UUID,
      NULLIF(v_item ->> 'scope_id', '')::UUID,
      NULLIF(v_item ->> 'emission_id', '')::UUID,
      NULLIF(v_item ->> 'fuel_id', '')::UUID,
      NULLIF(v_item ->> 'gas_id', '')::UUID,
      NULLIF(v_item ->> 'gwp_id', '')::UUID,
      NULLIF(v_item ->> 'process_id', '')::UUID,
      NULLIF(v_item ->> 'annual_id', '')::UUID,
      v_item ->> 'source_label',
      NULLIF(v_item ->> 'amount', '')::NUMERIC(18, 6),
      v_item ->> 'unit',
      NULLIF(v_item ->> 'heat', '')::NUMERIC(18, 6),
      COALESCE((v_item ->> 'use_default')::BOOLEAN, FALSE),
      NULLIF(v_item ->> 'start_date', '')::DATE,
      NULLIF(v_item ->> 'end_date', '')::DATE,
      v_item ->> 'note',
      v_item ->> 'document_path',
      NULLIF(v_item ->> 'co2', '')::NUMERIC(18, 6),
      NULLIF(v_item ->> 'ch4', '')::NUMERIC(18, 6),
      NULLIF(v_item ->> 'n2o', '')::NUMERIC(18, 6),
      COALESCE(NULLIF(v_item ->> 'result', '')::NUMERIC(18, 6), 0),
      COALESCE(NULLIF(v_item ->> 'status', '')::SMALLINT, 1),
      NULLIF(v_item ->> 'tree_age', '')::INTEGER,
      v_item ->> 'tree_name',
      v_item ->> 'tree_type',
      v_item ->> 'tree_growth'
    );

    IF jsonb_typeof(v_item -> 'detail_items') = 'array' THEN
      FOR v_detail IN SELECT * FROM jsonb_array_elements(v_item -> 'detail_items')
      LOOP
        INSERT INTO cic_netzero.emission_detail_items (record_id, detail_kind, payload, total)
        VALUES (
          v_record_id,
          COALESCE(NULLIF(v_detail ->> 'detail_kind', ''), 'other'),
          COALESCE(v_detail -> 'payload', '{}'::JSONB),
          NULLIF(v_detail ->> 'total', '')::NUMERIC(18, 6)
        );
      END LOOP;
    END IF;

    IF jsonb_typeof(v_item -> 'steel_items') = 'array' THEN
      FOR v_steel IN SELECT * FROM jsonb_array_elements(v_item -> 'steel_items')
      LOOP
        INSERT INTO cic_netzero.emission_steel_items (record_id, steel_id, amount, total)
        VALUES (
          v_record_id,
          NULLIF(v_steel ->> 'steel_id', '')::UUID,
          COALESCE(NULLIF(v_steel ->> 'amount', '')::NUMERIC(18, 6), 0),
          COALESCE(NULLIF(v_steel ->> 'total', '')::NUMERIC(18, 6), 0)
        );
      END LOOP;
    END IF;

    RETURN NEXT v_record_id;
  END LOOP;
END;
$$;

-- 2. Tenant-Safe Bulk Soft Delete
CREATE OR REPLACE FUNCTION cic_netzero.bulk_soft_delete_emissions(
  p_record_ids UUID[],
  p_company_ids UUID[]
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = cic_netzero, public
AS $$
DECLARE
  v_deleted_count INTEGER;
BEGIN
  UPDATE cic_netzero.emission_records
  SET deleted_at = now(), updated_at = now()
  WHERE id = ANY(p_record_ids)
    AND company_id = ANY(p_company_ids)
    AND deleted_at IS NULL;

  GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
  RETURN v_deleted_count;
END;
$$;

-- 3. Dashboard Monthly Aggregation (replaces 12 sequential queries in Laravel HomeController)
CREATE OR REPLACE FUNCTION cic_netzero.get_company_monthly_emissions(
  p_company_ids UUID[],
  p_year INTEGER
)
RETURNS TABLE (
  month_num INTEGER,
  total_tco2e NUMERIC(18, 6)
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = cic_netzero, public
AS $$
  WITH months AS (
    SELECT generate_series(1, 12) AS month_num
  )
  SELECT
    m.month_num,
    ROUND(COALESCE(SUM(r.result), 0), 3)::NUMERIC(18, 6) AS total_tco2e
  FROM months m
  LEFT JOIN cic_netzero.emission_records r
    ON EXTRACT(MONTH FROM r.end_date)::INTEGER = m.month_num
   AND EXTRACT(YEAR FROM r.end_date)::INTEGER = p_year
   AND r.company_id = ANY(p_company_ids)
   AND r.status = 1
   AND r.deleted_at IS NULL
  GROUP BY m.month_num
  ORDER BY m.month_num;
$$;

-- 4. Dashboard Scope Summary (current year vs previous year)
CREATE OR REPLACE FUNCTION cic_netzero.get_company_scope_summary(
  p_company_ids UUID[],
  p_year INTEGER
)
RETURNS TABLE (
  parent_scope_id UUID,
  parent_scope_name TEXT,
  parent_scope_slug TEXT,
  current_year_total NUMERIC(18, 6),
  previous_year_total NUMERIC(18, 6)
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = cic_netzero, public
AS $$
  SELECT
    ps.id AS parent_scope_id,
    ps.name AS parent_scope_name,
    ps.slug AS parent_scope_slug,
    ROUND(
      COALESCE(SUM(CASE WHEN EXTRACT(YEAR FROM r.end_date)::INTEGER = p_year THEN r.result ELSE 0 END), 0),
      3
    )::NUMERIC(18, 6) AS current_year_total,
    ROUND(
      COALESCE(SUM(CASE WHEN EXTRACT(YEAR FROM r.end_date)::INTEGER = p_year - 1 THEN r.result ELSE 0 END), 0),
      3
    )::NUMERIC(18, 6) AS previous_year_total
  FROM cic_netzero.scopes ps
  LEFT JOIN cic_netzero.scopes cs
    ON cs.parent_id = ps.id OR cs.id = ps.id
  LEFT JOIN cic_netzero.emission_records r
    ON r.scope_id = cs.id
   AND r.company_id = ANY(p_company_ids)
   AND r.status = 1
   AND r.deleted_at IS NULL
   AND EXTRACT(YEAR FROM r.end_date)::INTEGER IN (p_year, p_year - 1)
  WHERE ps.parent_id IS NULL
  GROUP BY ps.id, ps.name, ps.slug, ps.sort
  ORDER BY ps.sort;
$$;
