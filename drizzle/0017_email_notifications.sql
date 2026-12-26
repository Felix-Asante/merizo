CREATE TABLE "payment_reminder" (
	"from_member_id" text NOT NULL,
	"to_member_id" text NOT NULL,
	"sent_at" timestamp NOT NULL,
	CONSTRAINT "payment_reminder_from_member_id_to_member_id_pk" PRIMARY KEY("from_member_id","to_member_id")
);
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "email_payments" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "email_summary" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "summary_sent_at" timestamp;--> statement-breakpoint
ALTER TABLE "payment_reminder" ADD CONSTRAINT "payment_reminder_from_member_id_member_id_fk" FOREIGN KEY ("from_member_id") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_reminder" ADD CONSTRAINT "payment_reminder_to_member_id_member_id_fk" FOREIGN KEY ("to_member_id") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;