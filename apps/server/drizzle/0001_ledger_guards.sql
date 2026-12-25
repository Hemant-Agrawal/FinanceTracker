-- Checked at commit, once every posting of a transaction is in place.
CREATE FUNCTION check_transaction_balances() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  target uuid;
  posting_count integer;
  posting_total numeric;
BEGIN
  IF TG_TABLE_NAME = 'ledger_transaction' THEN
    target := NEW.id;
  ELSIF TG_OP = 'DELETE' THEN
    target := OLD.transaction_id;
  ELSE
    target := NEW.transaction_id;
  END IF;
  -- Gone together with its postings, for example when a whole space is removed.
  IF NOT EXISTS (SELECT 1 FROM ledger_transaction WHERE id = target) THEN
    RETURN NULL;
  END IF;
  SELECT count(*), COALESCE(sum(amount), 0) INTO posting_count, posting_total FROM posting WHERE transaction_id = target;
  IF posting_count < 2 OR posting_total <> 0 THEN
    RAISE EXCEPTION 'Transaction % does not balance', target USING ERRCODE = 'check_violation';
  END IF;
  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER posting_balances
  AFTER INSERT OR UPDATE OR DELETE ON posting
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION check_transaction_balances();
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER transaction_balances
  AFTER INSERT ON ledger_transaction
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION check_transaction_balances();
--> statement-breakpoint
CREATE FUNCTION refuse_audit_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'The audit log cannot be changed';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER audit_log_is_append_only
  BEFORE UPDATE OR DELETE OR TRUNCATE ON audit_log
  FOR EACH STATEMENT EXECUTE FUNCTION refuse_audit_change();
