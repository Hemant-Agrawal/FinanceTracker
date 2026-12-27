CREATE TABLE "bank_message" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"fingerprint" text NOT NULL,
	"date" date NOT NULL,
	"amount" bigint NOT NULL,
	"payee" text NOT NULL,
	"ending" text,
	"status" text NOT NULL,
	"transaction_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bank_message_user_id_fingerprint_unique" UNIQUE("user_id","fingerprint")
);
--> statement-breakpoint
CREATE TABLE "message_key" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"token_hash" text NOT NULL,
	"last_used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "message_key_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "rule" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"space_id" uuid NOT NULL,
	"text" text NOT NULL,
	"category_id" uuid NOT NULL,
	"rename" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ledger_account" ADD COLUMN "locked_until" date;--> statement-breakpoint
ALTER TABLE "ledger_account" ADD COLUMN "locked_balance" bigint;--> statement-breakpoint
ALTER TABLE "ledger_account" ADD COLUMN "endings" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "ledger_transaction" ADD COLUMN "refund_of" uuid;--> statement-breakpoint
ALTER TABLE "ledger_transaction" ADD COLUMN "needs_review" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "bank_message" ADD CONSTRAINT "bank_message_user_id_auth_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank_message" ADD CONSTRAINT "bank_message_transaction_id_ledger_transaction_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."ledger_transaction"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_key" ADD CONSTRAINT "message_key_user_id_auth_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rule" ADD CONSTRAINT "rule_space_id_space_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."space"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rule" ADD CONSTRAINT "rule_category" FOREIGN KEY ("space_id","category_id") REFERENCES "public"."ledger_account"("space_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bank_message_transaction_id_index" ON "bank_message" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "message_key_user_id_index" ON "message_key" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "rule_space_id_index" ON "rule" USING btree ("space_id");--> statement-breakpoint
ALTER TABLE "ledger_transaction" ADD CONSTRAINT "ledger_transaction_refund_of_ledger_transaction_id_fk" FOREIGN KEY ("refund_of") REFERENCES "public"."ledger_transaction"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ledger_transaction_refund" ON "ledger_transaction" USING btree ("refund_of") WHERE "ledger_transaction"."refund_of" is not null;--> statement-breakpoint
CREATE INDEX "ledger_transaction_review" ON "ledger_transaction" USING btree ("space_id") WHERE "ledger_transaction"."needs_review";