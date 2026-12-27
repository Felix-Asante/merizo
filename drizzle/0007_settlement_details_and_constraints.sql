ALTER TABLE "expense" DROP CONSTRAINT "expense_paid_by_user_id_member_id_fk";
--> statement-breakpoint
ALTER TABLE "expense_split" DROP CONSTRAINT "expense_split_member_id_member_id_fk";
--> statement-breakpoint
ALTER TABLE "monthly_periods" DROP CONSTRAINT "monthly_periods_finalized_by_user_id_member_id_fk";
--> statement-breakpoint
ALTER TABLE "settlement_items" DROP CONSTRAINT "settlement_items_from_member_id_member_id_fk";
--> statement-breakpoint
ALTER TABLE "settlement_items" DROP CONSTRAINT "settlement_items_to_member_id_member_id_fk";
--> statement-breakpoint
ALTER TABLE "settlements" ADD COLUMN "note" text;--> statement-breakpoint
ALTER TABLE "settlements" ADD COLUMN "settled_on" date;--> statement-breakpoint
ALTER TABLE "expense" ADD CONSTRAINT "expense_paid_by_user_id_member_id_fk" FOREIGN KEY ("paid_by_user_id") REFERENCES "public"."member"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expense_split" ADD CONSTRAINT "expense_split_member_id_member_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."member"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "monthly_periods" ADD CONSTRAINT "monthly_periods_finalized_by_user_id_member_id_fk" FOREIGN KEY ("finalized_by_user_id") REFERENCES "public"."member"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlement_items" ADD CONSTRAINT "settlement_items_from_member_id_member_id_fk" FOREIGN KEY ("from_member_id") REFERENCES "public"."member"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlement_items" ADD CONSTRAINT "settlement_items_to_member_id_member_id_fk" FOREIGN KEY ("to_member_id") REFERENCES "public"."member"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "member_org_user_uidx" ON "member" USING btree ("organization_id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "monthly_periods_org_year_month_uidx" ON "monthly_periods" USING btree ("organization_id","year","month");