ALTER TABLE "import_batch" ALTER COLUMN "account_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "import_batch" ADD COLUMN "made_accounts" uuid[] DEFAULT '{}' NOT NULL;