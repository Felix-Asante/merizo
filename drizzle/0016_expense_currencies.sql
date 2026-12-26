ALTER TABLE "expense" ADD COLUMN "original_amount" numeric;--> statement-breakpoint
ALTER TABLE "expense" ADD COLUMN "original_currency" text;--> statement-breakpoint
ALTER TABLE "expense" ADD COLUMN "exchange_rate" numeric;--> statement-breakpoint
ALTER TABLE "expense_split" ADD COLUMN "original_amount" numeric;