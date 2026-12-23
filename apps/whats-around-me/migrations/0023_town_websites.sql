-- The licence of the towns read from their own websites on 2026-12-23 (proofs: `licence_proof`), and the event websites
-- found on the same day that need a permission first.
INSERT INTO `source_licence` (`id`,`name`,`licence`,`commercial_use`,`obligations`,`status`) VALUES
('town-websites','Comuni con siti WordPress, CSI Piemonte, Siscom e Kibernetes (Nord Italia)','CC BY 4.0','yes','Citare il Comune e la licenza. Niente foto né testi di terzi. Una richiesta ogni 5 secondi per sito: i Comuni Siscom stanno tutti sullo stesso server.','active');--> statement-breakpoint
INSERT INTO `source_contact` (`id`,`name`,`website`,`area`,`terms`,`request`) VALUES
('piemonte-italia','Piemonte Italia (Regione Piemonte)','https://www.piemonteitalia.eu','piedmont','no_ban','Il 2026-12-23 aveva 674 eventi con date e coordinate, ma nessuna licenza scritta. Chiedere anche se c''è un formato aperto (API o file).'),
('torino-eventi','Calendario eventi della Città di Torino','https://eventi.comune.torino.it','piedmont','needs_permission','Il sito principale della Città è CC BY 4.0, questo scrive "Copyright": chiedere se la stessa licenza vale anche qui.'),
('visit-cuneese','Visit Cuneese','https://visitcuneese.it','piedmont','to_check',NULL),
('visit-genoa','Visit Genoa (Comune di Genova)','https://www.visitgenoa.it','liguria','to_check',NULL),
('la-mia-liguria','La Mia Liguria (Regione Liguria)','https://lamialiguria.it','liguria','to_check',NULL),
('turismo-fvg','PromoTurismoFVG','https://www.turismofvg.it','friuli-venezia-giulia','to_check',NULL),
('veneto-eu','Veneto, portale turistico della Regione','https://www.veneto.eu','veneto','needs_permission','Le condizioni chiedono un''autorizzazione per l''uso commerciale.'),
('visit-bergamo','Visit Bergamo','https://www.visitbergamo.net','lombardy','to_check',NULL),
('visit-brescia','Visit Brescia','https://www.visitbrescia.it','lombardy','to_check',NULL),
('varese-do-you-lake','Varese #DoYouLake','https://www.varesedoyoulake.it','lombardy','to_check',NULL);--> statement-breakpoint
UPDATE `source_contact` SET `terms` = 'needs_permission' WHERE `id` = 'visit-piemonte';--> statement-breakpoint
UPDATE `source_contact` SET `terms` = 'forbidden' WHERE `id` = 'visit-trentino';
