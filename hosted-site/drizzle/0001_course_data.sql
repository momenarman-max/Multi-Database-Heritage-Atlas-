ALTER TABLE bookings ADD COLUMN completed_at TEXT;
--> statement-breakpoint
ALTER TABLE bookings ADD COLUMN reviewed_at TEXT;
--> statement-breakpoint
ALTER TABLE users ADD COLUMN interests TEXT NOT NULL DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE users ADD COLUMN languages TEXT NOT NULL DEFAULT '[]';
