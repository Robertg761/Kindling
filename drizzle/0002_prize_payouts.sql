ALTER TABLE "picks" ADD COLUMN "payout_route" text;--> statement-breakpoint
ALTER TABLE "picks" ADD COLUMN "oc_payout_id" text;--> statement-breakpoint
ALTER TABLE "picks" ADD COLUMN "payout_sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "picks" ADD COLUMN "payout_error" text;--> statement-breakpoint
ALTER TABLE "picks" ADD COLUMN "contact_email" text;--> statement-breakpoint
ALTER TABLE "picks" ADD COLUMN "notified_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "picks" ADD CONSTRAINT "picks_payout_route_check" CHECK ("picks"."payout_route" is null or "picks"."payout_route" in ('contribution', 'invite'));