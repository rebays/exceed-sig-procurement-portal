ALTER TABLE "products" ALTER COLUMN "specs" SET DATA TYPE json;--> statement-breakpoint
ALTER TABLE "products" ALTER COLUMN "specs" SET DEFAULT '{}'::json;--> statement-breakpoint
ALTER TABLE "quote_items" ALTER COLUMN "specs_snapshot" SET DATA TYPE json;--> statement-breakpoint
ALTER TABLE "quote_items" ALTER COLUMN "specs_snapshot" SET DEFAULT '{}'::json;