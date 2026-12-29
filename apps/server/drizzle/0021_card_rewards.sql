CREATE TABLE "reward_entry" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"date" date NOT NULL,
	"kind" text NOT NULL,
	"amount" bigint NOT NULL,
	"cycle" date,
	"expires_on" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reward_entry_amount" CHECK ("reward_entry"."amount" >= 0)
);
--> statement-breakpoint
CREATE TABLE "reward_plan" (
	"account_id" uuid PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"earn" integer NOT NULL,
	"per" bigint NOT NULL,
	"statement_day" smallint,
	"cap" bigint,
	"point_value" integer,
	"valid_months" smallint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reward_plan_rate" CHECK ("reward_plan"."earn" >= 0 and "reward_plan"."per" > 0)
);
--> statement-breakpoint
CREATE TABLE "reward_rule" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"label" text NOT NULL,
	"texts" text[] DEFAULT '{}' NOT NULL,
	"earn" integer NOT NULL,
	"per" bigint NOT NULL,
	"cap" bigint,
	"base_after_cap" boolean DEFAULT false NOT NULL,
	CONSTRAINT "reward_rule_rate" CHECK ("reward_rule"."earn" >= 0 and "reward_rule"."per" > 0)
);
--> statement-breakpoint
CREATE TABLE "reward_rule_category" (
	"rule_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	CONSTRAINT "reward_rule_category_rule_id_category_id_pk" PRIMARY KEY("rule_id","category_id")
);
--> statement-breakpoint
ALTER TABLE "reward_entry" ADD CONSTRAINT "reward_entry_account_id_reward_plan_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."reward_plan"("account_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reward_plan" ADD CONSTRAINT "reward_plan_account_id_ledger_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."ledger_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reward_rule" ADD CONSTRAINT "reward_rule_account_id_reward_plan_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."reward_plan"("account_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reward_rule_category" ADD CONSTRAINT "reward_rule_category_rule_id_reward_rule_id_fk" FOREIGN KEY ("rule_id") REFERENCES "public"."reward_rule"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reward_rule_category" ADD CONSTRAINT "reward_rule_category_category_id_ledger_account_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."ledger_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "reward_entry_account_id_index" ON "reward_entry" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "reward_rule_account_id_index" ON "reward_rule" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "reward_rule_category_category_id_index" ON "reward_rule_category" USING btree ("category_id");