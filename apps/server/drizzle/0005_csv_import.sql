CREATE TABLE "import_batch" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"space_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"file_name" text NOT NULL,
	"opening_shifts" jsonb NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "import_row" (
	"account_id" uuid NOT NULL,
	"key" text NOT NULL,
	"batch_id" uuid NOT NULL,
	"transaction_id" uuid NOT NULL,
	"created" boolean NOT NULL,
	CONSTRAINT "import_row_account_id_key_pk" PRIMARY KEY("account_id","key"),
	CONSTRAINT "import_row_account_id_transaction_id_unique" UNIQUE("account_id","transaction_id")
);
--> statement-breakpoint
ALTER TABLE "ledger_account" ADD COLUMN "balance_date" date DEFAULT CURRENT_DATE NOT NULL;--> statement-breakpoint
ALTER TABLE "ledger_account" ADD COLUMN "import_mapping" jsonb;--> statement-breakpoint
ALTER TABLE "ledger_transaction" ADD COLUMN "bank_text" text;--> statement-breakpoint
ALTER TABLE "import_batch" ADD CONSTRAINT "import_batch_created_by_auth_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."auth_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_batch" ADD CONSTRAINT "import_batch_account" FOREIGN KEY ("space_id","account_id") REFERENCES "public"."ledger_account"("space_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_row" ADD CONSTRAINT "import_row_account_id_ledger_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."ledger_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_row" ADD CONSTRAINT "import_row_batch_id_import_batch_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."import_batch"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_row" ADD CONSTRAINT "import_row_transaction_id_ledger_transaction_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."ledger_transaction"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "import_row_batch_id_index" ON "import_row" USING btree ("batch_id");--> statement-breakpoint
-- Accounts that exist already: their balance was entered on the day of the opening transaction.
UPDATE "ledger_account" SET "balance_date" = COALESCE(
  (SELECT t."date" FROM "ledger_transaction" t JOIN "posting" p ON p."transaction_id" = t."id"
   WHERE t."type" = 'opening' AND p."position" = 0 AND p."account_id" = "ledger_account"."id" LIMIT 1),
  "ledger_account"."created_at"::date
);
