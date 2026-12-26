CREATE INDEX "expense_org_idx" ON "expense" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "expense_period_idx" ON "expense" USING btree ("period_id");--> statement-breakpoint
CREATE INDEX "expense_paid_by_idx" ON "expense" USING btree ("paid_by_user_id");--> statement-breakpoint
CREATE INDEX "expense_recurring_idx" ON "expense" USING btree ("recurring_expense_id");--> statement-breakpoint
CREATE INDEX "expense_split_expense_idx" ON "expense_split" USING btree ("expense_id");--> statement-breakpoint
CREATE INDEX "expense_split_member_idx" ON "expense_split" USING btree ("member_id");--> statement-breakpoint
CREATE INDEX "settlement_items_settlement_idx" ON "settlement_items" USING btree ("settlement_id");--> statement-breakpoint
CREATE INDEX "settlement_items_from_idx" ON "settlement_items" USING btree ("from_member_id");--> statement-breakpoint
CREATE INDEX "settlement_items_to_idx" ON "settlement_items" USING btree ("to_member_id");--> statement-breakpoint
CREATE INDEX "settlements_period_idx" ON "settlements" USING btree ("period_id");