CREATE TABLE "file_password" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"label" text NOT NULL,
	"data" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "statement_file" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"size" integer NOT NULL,
	"is_locked" boolean NOT NULL,
	"fingerprint" text NOT NULL,
	"data" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "statement_file_account" (
	"file_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	CONSTRAINT "statement_file_account_file_id_account_id_pk" PRIMARY KEY("file_id","account_id")
);
--> statement-breakpoint
ALTER TABLE "holding_import" ADD COLUMN "file_id" uuid;--> statement-breakpoint
ALTER TABLE "import_batch" ADD COLUMN "file_id" uuid;--> statement-breakpoint
ALTER TABLE "file_password" ADD CONSTRAINT "file_password_owner_id_auth_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "statement_file" ADD CONSTRAINT "statement_file_owner_id_auth_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "statement_file_account" ADD CONSTRAINT "statement_file_account_file_id_statement_file_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."statement_file"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "statement_file_account" ADD CONSTRAINT "statement_file_account_account_id_ledger_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."ledger_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "file_password_owner_id_index" ON "file_password" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "statement_file_owner_id_fingerprint_index" ON "statement_file" USING btree ("owner_id","fingerprint");--> statement-breakpoint
CREATE INDEX "statement_file_account_account_id_index" ON "statement_file_account" USING btree ("account_id");--> statement-breakpoint
ALTER TABLE "holding_import" ADD CONSTRAINT "holding_import_file_id_statement_file_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."statement_file"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_batch" ADD CONSTRAINT "import_batch_file_id_statement_file_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."statement_file"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "holding_import_file_id_index" ON "holding_import" USING btree ("file_id");--> statement-breakpoint
CREATE INDEX "import_batch_file_id_index" ON "import_batch" USING btree ("file_id");