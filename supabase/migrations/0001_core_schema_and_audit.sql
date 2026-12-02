-- ============================================================================
-- Migration 0001: Core Schema `cic_netzero`, Migration Tracker, Audit & Error Logs
-- Isolated 100% inside `cic_netzero` (safe for Supabase Cloud & Viettel Self-Host)
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS cic_netzero;

GRANT USAGE ON SCHEMA cic_netzero TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA cic_netzero
  GRANT SELECT ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA cic_netzero
  GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA cic_netzero
  GRANT ALL ON SEQUENCES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA cic_netzero
  GRANT EXECUTE ON FUNCTIONS TO authenticated, service_role;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Migration history ledger inside cic_netzero (never touches public)
CREATE TABLE IF NOT EXISTS cic_netzero._migrations (
  filename TEXT PRIMARY KEY,
  checksum TEXT NOT NULL,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Immutable Audit Log for all domain mutations
CREATE TABLE IF NOT EXISTS cic_netzero.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name TEXT NOT NULL,
  record_id TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
  actor_id UUID NULL,
  old_data JSONB NULL,
  new_data JSONB NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_table_created
  ON cic_netzero.audit_logs (table_name, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor
  ON cic_netzero.audit_logs (actor_id, created_at DESC);

-- Structured Server Error & Warning Log Sink (paired with src/lib/logger.ts)
CREATE TABLE IF NOT EXISTS cic_netzero.system_error_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  level TEXT NOT NULL CHECK (level IN ('warn', 'error')),
  module TEXT NOT NULL,
  action TEXT NOT NULL,
  message TEXT NOT NULL,
  request_id TEXT NOT NULL,
  actor_id UUID NULL,
  company_id UUID NULL,
  meta JSONB NULL,
  error_detail JSONB NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_system_error_logs_created
  ON cic_netzero.system_error_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_system_error_logs_level_module
  ON cic_netzero.system_error_logs (level, module, created_at DESC);

-- Helper: Safely read x-cic-actor-id UUID from PostgREST request headers
CREATE OR REPLACE FUNCTION cic_netzero.resolve_request_actor_id()
RETURNS UUID
LANGUAGE plpgsql
STABLE
SET search_path = cic_netzero, public
AS $$
DECLARE
  v_headers JSONB;
  v_raw_actor TEXT;
BEGIN
  BEGIN
    v_headers := NULLIF(current_setting('request.headers', true), '')::JSONB;
  EXCEPTION WHEN OTHERS THEN
    RETURN NULL;
  END;

  IF v_headers IS NULL THEN
    RETURN NULL;
  END IF;

  v_raw_actor := NULLIF(BTRIM(v_headers ->> 'x-cic-actor-id'), '');
  IF v_raw_actor IS NULL THEN
    RETURN NULL;
  END IF;

  BEGIN
    RETURN v_raw_actor::UUID;
  EXCEPTION WHEN OTHERS THEN
    RETURN NULL;
  END;
END;
$$;

-- Trigger Function: Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION cic_netzero.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = cic_netzero, public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- Trigger Function: Record INSERT/UPDATE/DELETE into cic_netzero.audit_logs
CREATE OR REPLACE FUNCTION cic_netzero.log_audit_event()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = cic_netzero, public
AS $$
DECLARE
  v_actor_id UUID;
  v_record_id TEXT;
BEGIN
  v_actor_id := cic_netzero.resolve_request_actor_id();

  IF TG_OP = 'INSERT' THEN
    v_record_id := COALESCE(to_jsonb(NEW) ->> 'id', '');
    INSERT INTO cic_netzero.audit_logs (table_name, record_id, action, actor_id, old_data, new_data)
    VALUES (TG_TABLE_NAME, v_record_id, 'INSERT', v_actor_id, NULL, to_jsonb(NEW));
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    v_record_id := COALESCE(to_jsonb(NEW) ->> 'id', '');
    INSERT INTO cic_netzero.audit_logs (table_name, record_id, action, actor_id, old_data, new_data)
    VALUES (TG_TABLE_NAME, v_record_id, 'UPDATE', v_actor_id, to_jsonb(OLD), to_jsonb(NEW));
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    v_record_id := COALESCE(to_jsonb(OLD) ->> 'id', '');
    INSERT INTO cic_netzero.audit_logs (table_name, record_id, action, actor_id, old_data, new_data)
    VALUES (TG_TABLE_NAME, v_record_id, 'DELETE', v_actor_id, to_jsonb(OLD), NULL);
    RETURN OLD;
  END IF;

  RETURN NULL;
END;
$$;
