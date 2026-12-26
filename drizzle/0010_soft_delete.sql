ALTER TABLE "organization" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "expense" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "settlements" ADD COLUMN "deleted_at" timestamp;