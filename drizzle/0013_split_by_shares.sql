ALTER TYPE "public"."split_type" ADD VALUE 'shares';--> statement-breakpoint
ALTER TABLE "expense_split" ADD COLUMN "shares" integer;