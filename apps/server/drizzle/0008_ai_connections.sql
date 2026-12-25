CREATE TABLE "ai_connection" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"token_hash" text NOT NULL,
	"access" text NOT NULL,
	"space_ids" uuid[] NOT NULL,
	"last_used_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_connection_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "ai_request" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"connection_id" uuid NOT NULL,
	"space_id" uuid NOT NULL,
	"action" jsonb NOT NULL,
	"before" jsonb,
	"title" text NOT NULL,
	"changes" jsonb NOT NULL,
	"note" text,
	"reason" text,
	"status" text NOT NULL,
	"result_ids" uuid[] DEFAULT '{}' NOT NULL,
	"decided_by" text,
	"decided_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ai_connection" ADD CONSTRAINT "ai_connection_user_id_auth_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_request" ADD CONSTRAINT "ai_request_connection_id_ai_connection_id_fk" FOREIGN KEY ("connection_id") REFERENCES "public"."ai_connection"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_request" ADD CONSTRAINT "ai_request_space_id_space_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."space"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_request" ADD CONSTRAINT "ai_request_decided_by_auth_user_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."auth_user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_connection_user_id_index" ON "ai_connection" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "ai_request_space_id_status_created_at_index" ON "ai_request" USING btree ("space_id","status","created_at");--> statement-breakpoint
CREATE INDEX "ai_request_connection_id_created_at_index" ON "ai_request" USING btree ("connection_id","created_at");