ALTER TABLE "access_link" ADD COLUMN "invited_user_id" text;--> statement-breakpoint
ALTER TABLE "split_link" ADD COLUMN "adopted" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "access_link" ADD CONSTRAINT "access_link_invited_user_id_auth_user_id_fk" FOREIGN KEY ("invited_user_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;