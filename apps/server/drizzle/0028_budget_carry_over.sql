ALTER TABLE "budget" ADD COLUMN "carry_from" date;--> statement-breakpoint
ALTER TABLE "budget" ADD COLUMN "carried_before" bigint DEFAULT 0 NOT NULL;