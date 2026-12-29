CREATE TABLE "auth_two_factor" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"secret" text NOT NULL,
	"backup_codes" text NOT NULL,
	"verified" boolean DEFAULT false NOT NULL,
	"failed_verification_count" integer DEFAULT 0 NOT NULL,
	"locked_until" timestamp with time zone,
	CONSTRAINT "auth_two_factor_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
DROP INDEX "posting_account_id_index";--> statement-breakpoint
DROP INDEX "ledger_transaction_list";--> statement-breakpoint
ALTER TABLE "auth_user" ADD COLUMN "two_factor_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "auth_two_factor" ADD CONSTRAINT "auth_two_factor_user_id_auth_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "auth_verification_identifier_index" ON "auth_verification" USING btree ("identifier");--> statement-breakpoint
CREATE INDEX "auth_verification_value_index" ON "auth_verification" USING btree ("value");--> statement-breakpoint
CREATE INDEX "ledger_transaction_voided" ON "ledger_transaction" USING btree ("space_id") WHERE "ledger_transaction"."voided_at" is not null;--> statement-breakpoint
CREATE INDEX "posting_balance" ON "posting" USING btree ("account_id","amount","foreign_amount");--> statement-breakpoint
CREATE INDEX "ledger_transaction_list" ON "ledger_transaction" USING btree ("space_id","date","created_at","id") WHERE "ledger_transaction"."voided_at" is null;