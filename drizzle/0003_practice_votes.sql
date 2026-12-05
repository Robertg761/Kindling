ALTER TABLE "votes" ADD COLUMN "practice" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- Every vote cast before this migration was cast in the practice round.
UPDATE "votes" SET "practice" = true;
