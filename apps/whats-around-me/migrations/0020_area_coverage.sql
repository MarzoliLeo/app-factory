CREATE TABLE `area_coverage` (
	`area` text NOT NULL,
	`day` text NOT NULL,
	`covered_towns` integer NOT NULL,
	`events` integer NOT NULL,
	PRIMARY KEY(`area`, `day`)
);
