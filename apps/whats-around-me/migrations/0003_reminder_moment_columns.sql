-- Reminders move from "the day, at 06:00 UTC for everyone" to "the moment, 07:00 in the user's time zone".
-- Reminders turned on before this change keep exactly the moment they had (06:00 UTC on their day, 07:00 in Italy
-- in winter) and the Italian zone, the only one those reminders were written for. 0004 then drops send_on.
ALTER TABLE `reminder` ADD `send_at` integer;--> statement-breakpoint
ALTER TABLE `reminder` ADD `time_zone` text;--> statement-breakpoint
UPDATE `reminder` SET `send_at` = (unixepoch(`send_on`) + 6 * 3600) * 1000, `time_zone` = 'Europe/Rome';
