CREATE TABLE "history_detail" (
	"audit_id" bigint PRIMARY KEY NOT NULL,
	"space_id" uuid NOT NULL,
	"name" text NOT NULL,
	"changes" jsonb DEFAULT '[]'::jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "history_detail" ADD CONSTRAINT "history_detail_audit_id_audit_log_id_fk" FOREIGN KEY ("audit_id") REFERENCES "public"."audit_log"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "history_detail" ADD CONSTRAINT "history_detail_space_id_space_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."space"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "history_detail_space_id_index" ON "history_detail" USING btree ("space_id");--> statement-breakpoint
CREATE FUNCTION refuse_history_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  -- Deeper than one means that the space itself is being deleted, and this goes with it.
  IF TG_OP = 'DELETE' AND pg_trigger_depth() > 1 THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION 'The history cannot be changed';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER history_detail_is_append_only
  BEFORE UPDATE OR DELETE ON history_detail
  FOR EACH ROW EXECUTE FUNCTION refuse_history_change();
--> statement-breakpoint
CREATE TRIGGER history_detail_is_never_emptied
  BEFORE TRUNCATE ON history_detail
  FOR EACH STATEMENT EXECUTE FUNCTION refuse_audit_change();
