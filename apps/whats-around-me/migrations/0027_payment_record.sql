CREATE TABLE `payment_record` (
	`id` text PRIMARY KEY NOT NULL,
	`happened_at` integer NOT NULL,
	`kind` text NOT NULL,
	`user_id` text,
	`customer_id` text,
	`reference` text NOT NULL,
	`amount` integer,
	`currency` text,
	`live` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `payment_record_customer_id_idx` ON `payment_record` (`customer_id`);--> statement-breakpoint
CREATE INDEX `payment_record_happened_at_idx` ON `payment_record` (`happened_at`);--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_legal_acceptance` (
	`user_id` text NOT NULL,
	`accepted_at` integer NOT NULL,
	`version` text NOT NULL,
	`locale` text NOT NULL,
	PRIMARY KEY(`user_id`, `accepted_at`)
);
--> statement-breakpoint
INSERT INTO `__new_legal_acceptance`("user_id", "accepted_at", "version", "locale") SELECT "user_id", "accepted_at", "version", "locale" FROM `legal_acceptance`;--> statement-breakpoint
DROP TABLE `legal_acceptance`;--> statement-breakpoint
ALTER TABLE `__new_legal_acceptance` RENAME TO `legal_acceptance`;--> statement-breakpoint
PRAGMA foreign_keys=ON;