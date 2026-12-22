-- The licences of the sources of northern Italy and of the rest of Switzerland, read on 2026-12-22 (proofs: `licence_proof`).
INSERT INTO `source_licence` (`id`,`name`,`licence`,`commercial_use`,`obligations`,`status`) VALUES
('opencity','Comuni su OpenCity Italia (Trentino, Veneto, Piemonte, Friuli, Liguria, Romagna)','CC BY 4.0','yes','Citare il Comune e la licenza. Niente foto né testi di terzi. Al massimo due richieste al secondo in tutto: i siti stanno sullo stesso server.','active'),
('open-data-hub','Open Data Hub Alto Adige','CC0 1.0','yes','Nessuno: è di pubblico dominio. Citiamo comunque la fonte. Solo gli eventi segnati CC0; niente foto. Senza chiave, al massimo 10 richieste al secondo.','active'),
('istat','ISTAT, confini dei Comuni 2026','CC BY 4.0','yes','Citare ISTAT. Usati solo per l''elenco dei Comuni della pagina /admin/sources.','active');--> statement-breakpoint
UPDATE `source_licence` SET `name` = 'Comuni su Municipium (tutto il Nord Italia)' WHERE `id` = 'municipium';--> statement-breakpoint
UPDATE `source_licence` SET `name` = 'Eventfrog (tutta la Svizzera)' WHERE `id` = 'eventfrog';--> statement-breakpoint
INSERT INTO `source_contact` (`id`,`name`,`website`,`area`,`terms`,`request`) VALUES
('hinto','Hinto (Berna: Bewegungsmelder, Konzerte Bern)','https://www.hinto.ch','switzerland','to_check','Secondo opendata.ch pubblica gli eventi in CC0 con un''API aperta, ma non c''è una pagina che lo scriva. Chiedere l''indirizzo dell''API e la conferma della licenza.'),
('saiten','Saiten (San Gallo, Svizzera orientale)','https://www.saiten.ch','switzerland','to_check',NULL),
('thurgaukultur','Thurgaukultur','https://www.thurgaukultur.ch','switzerland','to_check',NULL),
('culturoscope','culturoscoPe (Giura, Neuchâtel, Giura bernese)','https://www.culturoscope.ch','switzerland','to_check',NULL),
('berner-kulturagenda','Berner Kulturagenda','https://www.bka.ch','switzerland','to_check',NULL),
('openagenda-geneva','Agenda della Città di Ginevra, su OpenAgenda','https://openagenda.com','switzerland','to_check','Serve una chiave, e gli eventi aperti si fermano a marzo 2025: chiedere se l''agenda è ancora pubblicata.'),
('turismo-torino','Turismo Torino e Provincia','https://turismotorino.org','piedmont','to_check',NULL),
('visit-piemonte','VisitPiemonte','https://www.visitpiemonte.com','piedmont','to_check',NULL),
('visit-trentino','Visit Trentino','https://www.visittrentino.info','trentino-south-tyrol','to_check',NULL);
