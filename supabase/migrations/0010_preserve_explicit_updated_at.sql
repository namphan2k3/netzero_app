-- ============================================================================
-- Migration 0010: Preserve explicit updated_at during idempotent seed/imports
-- When a transaction sets `SET LOCAL cic_netzero.preserve_updated_at = 'on'`,
-- keep the explicit NEW.updated_at instead of overwriting with now().
-- Normal application UPDATEs leave the setting unset and auto-touch now().
-- ============================================================================

CREATE OR REPLACE FUNCTION cic_netzero.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = cic_netzero, public
AS $$
BEGIN
  IF current_setting('cic_netzero.preserve_updated_at', true) = 'on'
     AND NEW.updated_at IS NOT NULL THEN
    RETURN NEW;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
