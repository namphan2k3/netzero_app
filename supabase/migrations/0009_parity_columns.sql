-- Additive migration for 1:1 legacy parity fields (customer account permission, article meta/views)
ALTER TABLE cic_netzero.customer_profiles
  ADD COLUMN IF NOT EXISTS can_create_accounts boolean NOT NULL DEFAULT false;

ALTER TABLE cic_netzero.articles
  ADD COLUMN IF NOT EXISTS image_meta text,
  ADD COLUMN IF NOT EXISTS view_count integer NOT NULL DEFAULT 0;
