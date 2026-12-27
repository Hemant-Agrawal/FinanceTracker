-- Finds a part of a description without reading all of them. The space comes first, so a search never looks through
-- what others wrote, and stays fast for two letters too.
-- Both extensions come with Postgres. Where the server does not have them or does not allow them, everything still
-- works, only a search in many transactions takes longer. That must never keep the app from starting.
DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_trgm;
  CREATE EXTENSION IF NOT EXISTS btree_gin;
  CREATE INDEX ledger_transaction_search ON ledger_transaction
    USING gin (space_id, description gin_trgm_ops) WHERE voided_at IS NULL;
EXCEPTION
  WHEN insufficient_privilege OR undefined_file OR feature_not_supported OR undefined_object THEN
    RAISE NOTICE 'Search works without its index: %', SQLERRM;
END;
$$;
