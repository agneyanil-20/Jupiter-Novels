CREATE TABLE IF NOT EXISTS products(id TEXT PRIMARY KEY, content TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS photos(id TEXT PRIMARY KEY, bytes BLOB NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY, created TEXT NOT NULL, status TEXT NOT NULL, payload TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS settings(id TEXT PRIMARY KEY, content TEXT NOT NULL);
