CREATE TABLE "goal" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"space_id" uuid NOT NULL,
	"name" text NOT NULL,
	"target" bigint NOT NULL,
	"target_date" date,
	"finished_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "goal_space_id" UNIQUE("space_id","id"),
	CONSTRAINT "goal_target" CHECK ("goal"."target" > 0)
);
--> statement-breakpoint
CREATE TABLE "goal_account" (
	"account_id" uuid PRIMARY KEY NOT NULL,
	"space_id" uuid NOT NULL,
	"goal_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "goal_entry" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"goal_id" uuid NOT NULL,
	"date" date NOT NULL,
	"person" text NOT NULL,
	"amount" bigint NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "goal_entry_not_zero" CHECK ("goal_entry"."amount" <> 0)
);
--> statement-breakpoint
ALTER TABLE "ledger_transaction" ADD COLUMN "move_id" uuid;--> statement-breakpoint
ALTER TABLE "goal" ADD CONSTRAINT "goal_space_id_space_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."space"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goal_account" ADD CONSTRAINT "goal_account_account" FOREIGN KEY ("space_id","account_id") REFERENCES "public"."ledger_account"("space_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goal_account" ADD CONSTRAINT "goal_account_goal" FOREIGN KEY ("space_id","goal_id") REFERENCES "public"."goal"("space_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goal_entry" ADD CONSTRAINT "goal_entry_goal_id_goal_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goal"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goal_entry" ADD CONSTRAINT "goal_entry_created_by_auth_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."auth_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "goal_entry_goal_id_index" ON "goal_entry" USING btree ("goal_id");--> statement-breakpoint
CREATE INDEX "ledger_transaction_move" ON "ledger_transaction" USING btree ("move_id");