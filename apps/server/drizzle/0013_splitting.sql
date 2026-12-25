CREATE TABLE "split_account" (
	"space_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"account_id" uuid NOT NULL,
	CONSTRAINT "split_account_space_id_user_id_pk" PRIMARY KEY("space_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "split_entry" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"space_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"date" date NOT NULL,
	"description" text NOT NULL,
	"category" text NOT NULL,
	"amount" bigint NOT NULL,
	"paid_by_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"voided_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "split_entry_amount" CHECK ("split_entry"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "split_link" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entry_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"part" text NOT NULL,
	"transaction_id" uuid,
	CONSTRAINT "split_link_entry_id_user_id_part_unique" UNIQUE("entry_id","user_id","part")
);
--> statement-breakpoint
CREATE TABLE "split_person" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"space_id" uuid NOT NULL,
	"name" text NOT NULL,
	"user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "split_person_space_id" UNIQUE("space_id","id"),
	CONSTRAINT "split_person_user" UNIQUE("space_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "split_share" (
	"entry_id" uuid NOT NULL,
	"person_id" uuid NOT NULL,
	"amount" bigint NOT NULL,
	CONSTRAINT "split_share_entry_id_person_id_pk" PRIMARY KEY("entry_id","person_id"),
	CONSTRAINT "split_share_amount" CHECK ("split_share"."amount" > 0)
);
--> statement-breakpoint
ALTER TABLE "access_link" ADD COLUMN "person_id" uuid;--> statement-breakpoint
ALTER TABLE "split_account" ADD CONSTRAINT "split_account_space_id_space_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."space"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "split_account" ADD CONSTRAINT "split_account_user_id_auth_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."auth_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "split_account" ADD CONSTRAINT "split_account_account_id_ledger_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."ledger_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "split_entry" ADD CONSTRAINT "split_entry_created_by_auth_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."auth_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "split_entry" ADD CONSTRAINT "split_entry_space" FOREIGN KEY ("space_id") REFERENCES "public"."space"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "split_entry" ADD CONSTRAINT "split_entry_payer" FOREIGN KEY ("space_id","paid_by_id") REFERENCES "public"."split_person"("space_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "split_link" ADD CONSTRAINT "split_link_entry_id_split_entry_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."split_entry"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "split_link" ADD CONSTRAINT "split_link_user_id_auth_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."auth_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "split_link" ADD CONSTRAINT "split_link_transaction_id_ledger_transaction_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."ledger_transaction"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "split_person" ADD CONSTRAINT "split_person_space_id_space_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."space"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "split_person" ADD CONSTRAINT "split_person_user_id_auth_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."auth_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "split_share" ADD CONSTRAINT "split_share_entry_id_split_entry_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."split_entry"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "split_share" ADD CONSTRAINT "split_share_person_id_split_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."split_person"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "split_entry_space_id_date_index" ON "split_entry" USING btree ("space_id","date");--> statement-breakpoint
CREATE INDEX "split_link_transaction_id_index" ON "split_link" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "split_share_person_id_index" ON "split_share" USING btree ("person_id");--> statement-breakpoint
ALTER TABLE "access_link" ADD CONSTRAINT "access_link_person_id_split_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."split_person"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
-- People who already share a family space can split expenses there from the start.
INSERT INTO "split_person" ("space_id", "user_id", "name")
SELECT "space_member"."space_id", "space_member"."user_id", "auth_user"."name"
FROM "space_member"
JOIN "space" ON "space"."id" = "space_member"."space_id"
JOIN "auth_user" ON "auth_user"."id" = "space_member"."user_id"
WHERE "space"."kind" = 'family';
