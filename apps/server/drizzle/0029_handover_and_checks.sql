CREATE TABLE "bank_check_done" (
	"space_id" uuid NOT NULL,
	"key" text NOT NULL,
	"user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bank_check_done_space_id_key_pk" PRIMARY KEY("space_id","key")
);
--> statement-breakpoint
CREATE TABLE "handover_note" (
	"id" uuid PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"account_id" uuid,
	"data" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "handover_note_owner_id_account_id_unique" UNIQUE("owner_id","account_id")
);
--> statement-breakpoint
CREATE TABLE "handover_plan" (
	"owner_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"show_amounts" boolean DEFAULT true NOT NULL,
	"checked_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "handover_trustee" (
	"owner_id" text NOT NULL,
	"user_id" text NOT NULL,
	"wait_days" integer NOT NULL,
	"asked_at" timestamp with time zone,
	"opens_at" timestamp with time zone,
	"reminded_at" timestamp with time zone,
	"final_warning_at" timestamp with time zone,
	"opened_at" timestamp with time zone,
	"refused_at" timestamp with time zone,
	"read_notice_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "handover_trustee_owner_id_user_id_pk" PRIMARY KEY("owner_id","user_id"),
	CONSTRAINT "handover_trustee_wait" CHECK ("handover_trustee"."wait_days" between 7 and 180)
);
--> statement-breakpoint
CREATE TABLE "savings_rate" (
	"account_id" uuid PRIMARY KEY NOT NULL,
	"rate" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "bank_check_done" ADD CONSTRAINT "bank_check_done_space_id_space_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."space"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank_check_done" ADD CONSTRAINT "bank_check_done_user_id_auth_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."auth_user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handover_note" ADD CONSTRAINT "handover_note_owner_id_auth_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handover_note" ADD CONSTRAINT "handover_note_account_id_ledger_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."ledger_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handover_plan" ADD CONSTRAINT "handover_plan_owner_id_auth_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handover_trustee" ADD CONSTRAINT "handover_trustee_owner_id_auth_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handover_trustee" ADD CONSTRAINT "handover_trustee_user_id_auth_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "savings_rate" ADD CONSTRAINT "savings_rate_account_id_ledger_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."ledger_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "handover_trustee_user_id_index" ON "handover_trustee" USING btree ("user_id");