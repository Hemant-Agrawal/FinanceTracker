CREATE TABLE "card_goal" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"kind" text NOT NULL,
	"label" text NOT NULL,
	"spend" bigint NOT NULL,
	"period" text NOT NULL,
	"worth" bigint,
	CONSTRAINT "card_goal_spend" CHECK ("card_goal"."spend" > 0)
);
--> statement-breakpoint
CREATE TABLE "card_terms" (
	"account_id" uuid PRIMARY KEY NOT NULL,
	"statement_day" smallint,
	"annual_fee" bigint DEFAULT 0 NOT NULL,
	"fee_date" date,
	"skips_unrewarded" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "card_terms_fee" CHECK ("card_terms"."annual_fee" >= 0)
);
--> statement-breakpoint
ALTER TABLE "card_goal" ADD CONSTRAINT "card_goal_account_id_card_terms_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."card_terms"("account_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "card_terms" ADD CONSTRAINT "card_terms_account_id_ledger_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."ledger_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "card_goal_account_id_index" ON "card_goal" USING btree ("account_id");--> statement-breakpoint
-- The day of the bill now belongs to the card, because it also matters without rewards.
INSERT INTO "card_terms" ("account_id", "statement_day") SELECT "account_id", "statement_day" FROM "reward_plan";--> statement-breakpoint
ALTER TABLE "reward_plan" DROP COLUMN "statement_day";