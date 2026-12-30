-- One picture per event becomes a list: the ones already sent are its first. 0030 drops the old columns.
UPDATE event_submission SET pictures = json_array(json(picture)) WHERE picture IS NOT NULL AND picture <> 'null';--> statement-breakpoint
UPDATE event_submission SET published_pictures = json_array(json(published_picture)) WHERE published_picture IS NOT NULL AND published_picture <> 'null';
