# Dove è salvata ogni cosa

La mappa dei contenuti. Tutto ciò che cambia nel tempo sta su **Cloudflare**; nel codice solo regole ed elenchi fissi.
Le tabelle si vedono da: dashboard di Cloudflare → Storage & databases → D1 → `whats-around-me` → Explore data. I file da:
R2 → nome del bucket. Come è fatta ogni tabella: `app/services/database/schema.ts`.

| Cosa | Dove, esattamente |
|---|---|
| Eventi delle fonti, e quelli approvati delle persone | D1, tabella `event` |
| Eventi scritti dalle persone, con lo stato della revisione | D1, tabella `event_submission` |
| Evento non ancora inviato (bozza, foto comprese) | solo nel browser di chi scrive: IndexedDB `event-draft`, tabella `drafts` |
| Se un evento è per adulti | D1, tabella `event`, colonna `adults_only` |
| Data di nascita, solo di chi ha aperto un evento per adulti | D1, tabella `user`, colonna `birth_date` |
| Eventi salvati e promemoria | D1, tabelle `saved_event` e `reminder` |
| Abbonamento di ogni persona (stato, date, prova usata) | D1, tabella `subscription`; carte, indirizzi e fatture solo in Stripe |
| Registro dei pagamenti: prove, addebiti, pagamenti falliti, rimborsi, contestazioni, disdette (per sempre) | D1, tabella `payment_record` ([payments.md](payments.md)); ricevute, nomi e carte solo in Stripe |
| Eventi in evidenza | D1, tabella `featured_event` |
| Chi ha accettato condizioni e privacy (versione, lingua, momento) | D1, tabella `legal_acceptance` ([legal.md](legal.md)) |
| Chi ha usato il codice promozionale e fino a quando | D1, tabella `promo_redemption`; del codice solo l'impronta, nel segreto `PROMO_CODE_HASH` del Worker |
| Luoghi cercati nelle ultime 5 ore, per i limiti dei piani | con un account: D1, tabella `searched_place`; senza: cookie firmato `places` nel browser |
| Recensioni degli eventi, comprese quelle segnalate | D1, tabella `event_review` |
| Foto delle recensioni | R2 `whats-around-me-event-pictures`, `reviews/<id della recensione>/`; l'elenco in D1, `event_review`, colonna `photos` |
| Quante volte un evento pubblicato è stato aperto e salvato | D1, tabella `event_submission`, colonne `opened` e `saved` |
| Limiti di ogni piano | `app/models/plan.ts` |
| Paesi con le pagine per Google | `app/models/towns.ts` |
| Esito degli import di ogni notte (30 giorni) | D1, tabella `import_run` |
| Aperture, salvataggi e clic per fonte e giorno (13 mesi) | D1, tabella `source_engagement` |
| Copertura di ogni giorno: Comuni coperti ed eventi per regione (per sempre) | D1, tabella `area_coverage` |
| Siti da contattare, richiesta e risposta | D1, tabella `source_contact` |
| Licenze delle fonti, e indice delle prove | D1, tabelle `source_licence` e `licence_proof` |
| Lavori da fare a mano, con la scadenza | D1, tabella `manual_task` |
| Pagine delle licenze salvate come prova | R2 `whats-around-me-sources`, `licences/<pagina>/<giorno>.html` |
| Analisi e strategie (monetizzazione, contatti delle fonti), un file per versione | R2 `whats-around-me-sources`, `strategy/<argomento>/<giorno>.md` |
| Immagini astratte mostrate nell'app | R2 `whats-around-me-sources`, `event-images/<tipo>/<nome>.webp` |
| Scene realistiche messe da parte, non usate | R2 `whats-around-me-sources`, `event-images-set-aside/<tipo>/<nome>.webp` |
| Foto e locandine caricate dalle persone | R2 `whats-around-me-event-pictures`, `<id dell'evento>/`; l'ordine in D1, `event_submission`, colonne `pictures` e `published_pictures` |
| Foto degli eventi copiate dalle fonti | R2 `whats-around-me-event-pictures`, `sources/<fonte>/`; quelle bloccate in `blocked/<fonte>/` |
| Pagine dei Comuni già lette dagli importatori | KV `whats-around-me-event-pages` |
| Quali fonti si importano, e quali sono in attesa (`ON_HOLD`) | repository `whats-around-me-data`, `src/sources.ts` |
| Nome, sito e licenza delle fonti mostrati nell'app | `app/models/data-source.ts` |
| Che cosa offre ogni sito valutato | [sources/README.md](sources/README.md) |
| Elenco dei Comuni per la copertura | `app/services/sources/towns.json` |
| Copertura di adesso per provincia, e voti delle fonti | da nessuna parte: la pagina `/admin/sources` li calcola quando si apre |
