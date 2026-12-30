ALTER TABLE "ledger_account" ADD COLUMN "for_splitting" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- What a group owes someone was listed like an account until now.
UPDATE "ledger_account" SET "for_splitting" = true WHERE "id" IN (SELECT "account_id" FROM "split_account");
--> statement-breakpoint
-- Those of deleted groups. People's own accounts are in the log from the day they were added, these never were.
UPDATE "ledger_account" SET "for_splitting" = true
WHERE "kind" = 'other' AND "name" LIKE 'Splitting: %' AND NOT EXISTS (
  SELECT 1 FROM "audit_log" WHERE "action" = 'account.create' AND "subject_id" = "ledger_account"."id"::text
);
--> statement-breakpoint
-- Everyone gets a wallet, unless there is cash already.
INSERT INTO "ledger_account" ("id", "space_id", "name", "kind")
SELECT gen_random_uuid(), "space"."id", 'Cash', 'cash' FROM "space"
WHERE "space"."kind" = 'private' AND NOT EXISTS (
  SELECT 1 FROM "ledger_account" WHERE "ledger_account"."space_id" = "space"."id" AND "ledger_account"."kind" = 'cash'
)
ON CONFLICT DO NOTHING;
