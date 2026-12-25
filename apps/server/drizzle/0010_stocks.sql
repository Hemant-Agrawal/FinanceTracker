ALTER TABLE "holding_entry" ALTER COLUMN "import_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "holding" ADD COLUMN "kind" text DEFAULT 'fund' NOT NULL;--> statement-breakpoint
ALTER TABLE "holding" ADD COLUMN "symbol" text;--> statement-breakpoint
ALTER TABLE "holding" ADD COLUMN "typed_price" bigint;--> statement-breakpoint
ALTER TABLE "holding" ADD COLUMN "typed_price_date" date;--> statement-breakpoint
ALTER TABLE "holding_entry" ADD COLUMN "ratio_from" integer;--> statement-breakpoint
ALTER TABLE "holding_entry" ADD COLUMN "ratio_to" integer;--> statement-breakpoint
ALTER TABLE "holding_import" ADD COLUMN "kind" text DEFAULT 'fund' NOT NULL;