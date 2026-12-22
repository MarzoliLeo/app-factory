-- The sources of Lombardy: the regional register of fairs, and its towns on Municipium (same licence as the others).
INSERT INTO `source_licence` (`id`,`name`,`licence`,`commercial_use`,`obligations`,`status`) VALUES ('lombardy-fairs','Sagre e fiere della Regione Lombardia','CC0 1.0','yes','Nessuno: è di pubblico dominio. Citiamo comunque la Regione. Il portale chiede almeno un secondo tra due richieste.','active');--> statement-breakpoint
UPDATE `source_licence` SET `name` = 'Comuni su Municipium (Emilia-Romagna e Lombardia)' WHERE `id` = 'municipium';
