CREATE TABLE "exchange_rate" (
	"currency" text NOT NULL,
	"date" date NOT NULL,
	"rate" bigint NOT NULL,
	CONSTRAINT "exchange_rate_currency_date_pk" PRIMARY KEY("currency","date")
);
--> statement-breakpoint
ALTER TABLE "ledger_account" ADD COLUMN "rate" bigint;--> statement-breakpoint
ALTER TABLE "ledger_account" ADD COLUMN "rate_date" date;--> statement-breakpoint
ALTER TABLE "ledger_account" ADD COLUMN "standard_name" text;--> statement-breakpoint
ALTER TABLE "ledger_account" ADD COLUMN "hidden_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "posting" ADD COLUMN "foreign_amount" bigint;--> statement-breakpoint
UPDATE "ledger_account" SET "standard_name" = "name" WHERE "kind" IN ('expense', 'income');--> statement-breakpoint
ALTER TABLE "ledger_account" ADD CONSTRAINT "ledger_account_rate" CHECK ("ledger_account"."currency" = 'INR' or ("ledger_account"."rate" > 0 and "ledger_account"."rate_date" is not null));--> statement-breakpoint
ALTER TABLE "posting" ADD CONSTRAINT "posting_same_sign" CHECK (sign("posting"."foreign_amount") = sign("posting"."amount"));