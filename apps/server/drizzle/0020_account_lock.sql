-- An account that was checked against the bank keeps the balance it had on that day. Checked at commit, once everything
-- is in place, so a change that leaves the balance as it was, such as another category, is fine.
CREATE FUNCTION check_account_lock(account uuid) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  until date;
  expected bigint;
  found numeric;
  checked text := COALESCE(current_setting('financetracker.locks', true), '');
BEGIN
  SELECT locked_until, locked_balance INTO until, expected FROM ledger_account WHERE id = account;
  -- By now nothing changes any more, so once for each account is enough, also for thousands of rows.
  IF until IS NULL OR checked LIKE '%' || account || '%' THEN
    RETURN;
  END IF;
  SELECT COALESCE(sum(COALESCE(p.foreign_amount, p.amount)), 0) INTO found
    FROM posting p JOIN ledger_transaction t ON t.id = p.transaction_id
    WHERE p.account_id = account AND t.voided_at IS NULL AND t.date <= until;
  IF found <> expected THEN
    RAISE EXCEPTION 'The checked balance of an account would change' USING ERRCODE = 'FT001';
  END IF;
  PERFORM set_config('financetracker.locks', checked || ' ' || account, true);
END;
$$;
--> statement-breakpoint
CREATE FUNCTION keep_account_locks() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  account uuid;
BEGIN
  IF TG_TABLE_NAME = 'posting' THEN
    IF TG_OP <> 'INSERT' THEN PERFORM check_account_lock(OLD.account_id); END IF;
    IF TG_OP <> 'DELETE' THEN PERFORM check_account_lock(NEW.account_id); END IF;
  ELSE
    FOR account IN SELECT account_id FROM posting WHERE transaction_id = NEW.id LOOP
      PERFORM check_account_lock(account);
    END LOOP;
  END IF;
  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER posting_locks
  AFTER INSERT OR UPDATE OR DELETE ON posting
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION keep_account_locks();
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER transaction_locks
  AFTER UPDATE OF date, voided_at ON ledger_transaction
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION keep_account_locks();
