ALTER TABLE "bank_message" ADD COLUMN "balance" bigint;--> statement-breakpoint
ALTER TABLE "ledger_account" ADD COLUMN "bank_balance" bigint;--> statement-breakpoint
ALTER TABLE "ledger_account" ADD COLUMN "bank_balance_date" date;--> statement-breakpoint
ALTER TABLE "ledger_account" ADD COLUMN "bank_balance_at" timestamp with time zone;