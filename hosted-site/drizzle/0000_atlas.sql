CREATE TABLE users(id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, salt TEXT NOT NULL, verifier TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE sessions(token TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE bookings(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,offering_type TEXT NOT NULL,offering_id TEXT NOT NULL,site_id TEXT NOT NULL,guide_id TEXT,service_at TEXT NOT NULL,departure_at TEXT,status TEXT NOT NULL,rating INTEGER,body TEXT,created_at TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX bookings_by_user ON bookings(user_id,created_at);
