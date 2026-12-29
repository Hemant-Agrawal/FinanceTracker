CREATE TABLE "asset" (
	"account_id" uuid PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"matures_on" date,
	"maturity_value" bigint,
	"closed_on" date,
	"closing_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "asset_value" (
	"account_id" uuid NOT NULL,
	"date" date NOT NULL,
	"value" bigint NOT NULL,
	"invested" bigint,
	CONSTRAINT "asset_value_account_id_date_pk" PRIMARY KEY("account_id","date"),
	CONSTRAINT "asset_value_not_negative" CHECK ("asset_value"."value" >= 0 and "asset_value"."invested" >= 0)
);
--> statement-breakpoint
ALTER TABLE "asset" ADD CONSTRAINT "asset_account_id_ledger_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."ledger_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset" ADD CONSTRAINT "asset_closing_id_ledger_transaction_id_fk" FOREIGN KEY ("closing_id") REFERENCES "public"."ledger_transaction"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_value" ADD CONSTRAINT "asset_value_account_id_asset_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."asset"("account_id") ON DELETE cascade ON UPDATE no action;