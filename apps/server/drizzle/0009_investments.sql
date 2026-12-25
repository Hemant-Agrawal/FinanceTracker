CREATE TABLE "fund_price" (
	"isin" text NOT NULL,
	"date" date NOT NULL,
	"price" bigint NOT NULL,
	CONSTRAINT "fund_price_isin_date_pk" PRIMARY KEY("isin","date"),
	CONSTRAINT "price_positive" CHECK ("fund_price"."price" > 0)
);
--> statement-breakpoint
CREATE TABLE "holding" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"space_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"isin" text NOT NULL,
	"name" text NOT NULL,
	"folio_hash" text NOT NULL,
	"folio_end" text NOT NULL,
	"statement_to" date NOT NULL,
	"statement_price" bigint,
	"statement_price_date" date,
	"statement_cost" bigint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "holding_account_id_isin_folio_hash_unique" UNIQUE("account_id","isin","folio_hash")
);
--> statement-breakpoint
CREATE TABLE "holding_entry" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"holding_id" uuid NOT NULL,
	"import_id" uuid NOT NULL,
	"key" text NOT NULL,
	"position" integer NOT NULL,
	"date" date NOT NULL,
	"type" text NOT NULL,
	"text" text NOT NULL,
	"amount" bigint,
	"units" bigint,
	"price" bigint,
	CONSTRAINT "holding_entry_holding_id_key_unique" UNIQUE("holding_id","key")
);
--> statement-breakpoint
CREATE TABLE "holding_import" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"space_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"period_to" date NOT NULL,
	"before" jsonb NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "holding" ADD CONSTRAINT "holding_account" FOREIGN KEY ("space_id","account_id") REFERENCES "public"."ledger_account"("space_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "holding_entry" ADD CONSTRAINT "holding_entry_holding_id_holding_id_fk" FOREIGN KEY ("holding_id") REFERENCES "public"."holding"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "holding_entry" ADD CONSTRAINT "holding_entry_import_id_holding_import_id_fk" FOREIGN KEY ("import_id") REFERENCES "public"."holding_import"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "holding_import" ADD CONSTRAINT "holding_import_created_by_auth_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."auth_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "holding_import" ADD CONSTRAINT "holding_import_account" FOREIGN KEY ("space_id","account_id") REFERENCES "public"."ledger_account"("space_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "holding_entry_import_id_index" ON "holding_entry" USING btree ("import_id");