ALTER TABLE "invitation" ADD COLUMN "guest_id" text;--> statement-breakpoint
ALTER TABLE "member" ADD COLUMN "is_guest" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_guest_id_member_id_fk" FOREIGN KEY ("guest_id") REFERENCES "public"."member"("id") ON DELETE set null ON UPDATE no action;