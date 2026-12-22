CREATE TABLE `events` (
	`id` integer NOT NULL,
	`phase` text NOT NULL,
	`n` integer NOT NULL,
	`cost` real NOT NULL,
	`status` text NOT NULL,
	`record` text NOT NULL,
	`created` integer NOT NULL,
	PRIMARY KEY(`id`, `phase`, `n`)
);
--> statement-breakpoint
CREATE TABLE `studies` (
	`id` integer PRIMARY KEY NOT NULL,
	`plan` text NOT NULL,
	`created` integer NOT NULL
);
