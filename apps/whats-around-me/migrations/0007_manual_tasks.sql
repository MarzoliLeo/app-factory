CREATE TABLE `manual_task` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`reason` text NOT NULL,
	`steps` text NOT NULL,
	`done_when` text NOT NULL,
	`repeat_every_days` integer,
	`last_done_on` text,
	`next_due_on` text
);
