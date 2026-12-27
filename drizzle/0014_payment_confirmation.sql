ALTER TABLE "settlements" ADD COLUMN "confirmed_at" timestamp;--> statement-breakpoint
-- Payments from before this existed count as confirmed
UPDATE "settlements" SET "confirmed_at" = "created_at";
