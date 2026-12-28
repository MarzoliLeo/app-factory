# Sorgenti

I siti da cui prendiamo, o potremmo prendere, gli eventi. Zone: **Emilia-Romagna**, **Ticino**, il resto del **Nord Italia** e della **Svizzera** (queste due controllate il 2026-12-22, le altre il 2026-12-15).

- **Accesso**: `API` · `feed` (iCal, RSS) · `dati` (eventi già strutturati nella pagina) · `HTML` (da leggere dalla pagina).
- **Stato**: `attiva` (la importiamo) · `nuova` (trovata, da integrare) · `scartata`.
- Licenze e prove, con la data: su Cloudflare, spiegato in [licences.md](licences.md).
- Prima di integrarne una: rileggere le condizioni, salvarne la prova, misurare il rate limit, poi una riga in `docs/sources.md` del repository `whats-around-me-data`.

## ✉️ Siti da contattare

Leo, 2026-12-22: quando resteranno solo loro da inserire, si farà un sistema che manda le email. Fino ad allora **non si
scrive a nessuno** (Leo, 2026-12-21).

A chi scrivere, che cosa chiedere e la risposta stanno nel **database D1 `whats-around-me`, tabella `source_contact`**:
227 siti il 2026-12-23. Si legge con `pnpm contacts`, o dalla dashboard di Cloudflare; i totali per regione sono nella
pagina `/admin/sources`. Le tabelle qui sotto dicono solo che cosa offre ogni sito.

| Colonna | Che cosa dice |
|---|---|
| `terms` | che cosa dicono oggi le condizioni: `no_ban` (🟡), `needs_permission` (🟠), `to_check` (❔: prima leggerle), `forbidden` (⛔: per ultimi, solo se manca un'altra fonte) |
| `request` | la richiesta, solo se diversa dal solito permesso di mostrare gli eventi, anche in un'app che guadagna |
| `email` | vuota finché non si trova. Per gli enti pubblici: [IndicePA](https://indicepa.gov.it/), l'elenco ufficiale |
| `status` | `to_write`, `sent`, `granted`, `refused`, con i giorni in `sent_on` e `answered_on` |

Non serve scrivere ai Comuni con la licenza già letta: a loro manca solo il lettore. Restano da controllare 97 Comuni
emiliano-romagnoli (altre piattaforme o non raggiungibili): chi risulterà senza licenza entra nella tabella.

## ✅ Permesso esplicito

Licenza aperta, o API offerta a terzi. Serve sempre citare la fonte. Le foto hanno spesso una licenza a parte.

### Emilia-Romagna

| Sito | Categoria | Zona | Contenuti | Accesso | Stato |
|---|---|---|---|---|---|
| [Emilia-Romagna Turismo](https://www.visitemiliaromagna.com/it) | Turismo | tutta la regione | fiere, sagre, mostre, Natale | API | attiva |
| [Comuni su OpenCity](#comuni-per-piattaforma) | Comune | 10 Comuni (Lugo e Bassa Romagna, Brescello) | eventi comunali (55 futuri su 3.155) | API | nuova |
| [Comuni su Municipium](#comuni-per-piattaforma) | Comune | 35 Comuni (Forlì, Piacenza, Riccione, Cento, Bellaria…) | eventi comunali, mostre, teatro | HTML | attiva |
| [Comuni su OpenCity](#comuni-per-piattaforma) | Comune | 9 Comuni (Lugo, Massa Lombarda, Alfonsine…) | 44 eventi il 2026-12-22 | API (CC BY 4.0) | attiva |
| [Comuni su WordPress](#comuni-per-piattaforma) | Comune | 59 Comuni (Ravenna, Cesena, Carpi, Fidenza…) | eventi comunali | HTML (CC BY 4.0) | 28 pronti ³ |
| [Comuni su Lepida](#comuni-per-piattaforma) | Comune | 69 Comuni (Bologna, Faenza, Casalecchio…) | eventi comunali | HTML ¹ | nuova |
| [Fiere su aree pubbliche](https://wwwservizi.regione.emilia-romagna.it/sagre/ris_ricerca_sagre.asp) | Sagre | tutta la regione | 408 fiere e sagre, 163 Comuni, solo giorno di inizio | pagina salvata a mano (robots.txt chiuso ai programmi) | attiva |
| [Bollettino Ufficiale](https://bur.regione.emilia-romagna.it/) | Sagre | tutta la regione | calendari annuali: fiere, rievocazioni storiche, carnevali | HTML | nuova |
| [EmiliaRomagnaCultura](https://www.emiliaromagnacultura.it/) | Cultura | tutta la regione | mostre, teatro, musica, cinema | HTML | nuova |
| [Visit Romagna](https://www.visitromagna.it/eventi) | Turismo | Romagna, Ferrara | feste, sagre, eventi in riviera | HTML | nuova |
| [Ravenna Turismo](https://www.turismo.ra.it/eventi/) | Turismo | Ravenna | cultura, visite, feste | HTML | nuova |

Comuni WordPress, letti il 2026-12-22 e 23: il lettore c'è per quelli con l'elenco in `/vivere-il-comune/eventi/` e almeno un evento recente. Ravenna ha la licenza, ma il suo elenco si carica solo nel browser.

**Bologna, [Agenda Cultura](https://opendata.comune.bologna.it/explore/dataset/eventi-bologna-agenda-cultura/)** (letta il 2026-12-22): 740 eventi futuri con coordinate, CC BY 4.0, ogni giorno. **Ferma**: il `robots.txt` del portale chiude `/api/` ai programmi. L'importatore è pronto ma non attivo; serve un sì scritto del Comune.

Licenza CC BY 4.0 trovata su 54 dei 59 Comuni WordPress, 9 dei 10 OpenCity e 35 dei 39 Municipium (questi letti uno per uno il 2026-12-18: fuori Castell'Arquato, Gatteo e Piozzano, senza note legali, e Rimini, sito non raggiungibile); per Lepida controllata solo su Bologna e Faenza.

¹ Pagine disegnate da JavaScript: prima va capito da dove leggono i dati.

### Ticino

| Sito | Categoria | Zona | Contenuti | Accesso | Stato |
|---|---|---|---|---|---|
| [Agenda culturale del Cantone](https://www4.ti.ch/decs/dcsu/uapcd/progetti-ed-eventi/agenda-culturale) | Cultura | Ticino, Grigioni italiano | mostre, concerti, teatro, conferenze, laboratori (365 futuri il 2026-12-21) | [API](https://www3.ti.ch/Servizi/DECS/AC/v1/eventi) senza chiave ⁵ | attiva |
| [MySwitzerland OpenData](https://developer.myswitzerland.io/) | Turismo | Svizzera | attrazioni, gite, biglietti, escursioni: **nessun evento** ⁶ | API (chiave) | scartata |
| [Eventfrog](https://eventfrog.ch/) | Biglietti | Ticino, Grigioni italiano | feste, concerti, carnevali, sport, corsi (36 il 2026-12-21) | API (chiave) ² | attiva |

² Condizioni lette il 2026-12-21 ([AGB, § 18](https://eventfrog.ch/en/agb.html)): si possono mostrare sul proprio sito, senza modificarli e senza passarli ad altri, aggiornandoli ogni giorno e solo per annunciare l'evento. Eventfrog [offre l'API](https://eventfrog.ch/de/uns/kooperationen/schnittstellen-iframe.html) apposta a "portali cittadini, media e piattaforme di eventi". Fuori i giochi da telefono pubblicati per ogni giorno dell'anno. Le foto si copiano da noi ([event-images.md](../event-images.md)). In Emilia-Romagna non ha eventi. Chiave: nel proprio account, *Settings* → *API keys* → *Create API key*, tipo *Public API* ([guida](https://eventfrog.ch/en/help/organizer/settings/api/api-keys.html)); ha una scadenza, con avviso via email. Limiti per account: 30 richieste al minuto, 2000 al giorno.

⁵ La [pagina dell'agenda](https://www4.ti.ch/decs/dcsu/uapcd/progetti-ed-eventi/agenda-culturale), riletta il 2026-12-21, dice che i dati sono "liberamente utilizzabili anche tramite API" con licenza **CC BY-SA 4.0**: uso commerciale permesso citando la fonte, nessuna email da scrivere. Vale più delle note legali generali di ti.ch, che parlano di uso non commerciale. Foto e locandine sono degli organizzatori: non si prendono.

⁶ Provata con la chiave il 2026-12-21: l'API ha solo destinazioni, attrazioni, offerte e tour. Le 3883 offerte sono biglietti, corsi, gite ed escape room con un periodo di vendita, non la data di un evento; nessuna delle 1448 attrazioni ha una data. Le [condizioni](https://developer.myswitzerland.io/terms-and-conditions/) andrebbero bene (CC BY-SA 4.0, uso commerciale permesso, foto escluse): da riguardare se un giorno aggiungono gli eventi, o per mostrare luoghi da visitare.

## 🟡 Nessun divieto trovato

Non vietano in modo chiaro, ma nemmeno autorizzano: prima di usarli conviene scrivere una mail.

### Emilia-Romagna

| Sito | Categoria | Zona | Contenuti | Accesso | Stato |
|---|---|---|---|---|---|
| [Comuni su Plone](#comuni-per-piattaforma) | Comune | 49 Comuni (Parma, Reggio, Imola, Sassuolo…) | eventi comunali, cultura, bambini | API | nuova ³ |
| [Ferrara Info](https://www.ferrarainfo.com/it/vivi-gli-eventi) | Turismo | Ferrara e provincia | mostre, feste, sagre, Comacchio | API | nuova |
| [Visit Modena](https://www.visitmodena.it/it/eventi) | Turismo | Modena e provincia | cultura, gusto, motori | API | nuova |
| [Reggio Emilia Welcome](https://www.reggioemiliawelcome.it/it) | Turismo | Reggio Emilia e provincia | cultura, feste, Appennino | API | nuova |
| [IF Imola Faenza](https://www.imolafaenza.it/eventi-if/) | Turismo | Imola, Faenza, colline | gusto, motori, ceramica | API | nuova |
| [Visit Piacenza](https://visitpiacenza.it/) | Turismo | Piacenza e provincia | castelli, gusto, feste | HTML | nuova |
| [Riviera di Rimini](https://riviera.rimini.it/it) | Turismo | provincia di Rimini | feste, spiaggia, sagre | HTML | nuova |
| [Visit Rimini](https://www.visitrimini.com/) | Turismo | Rimini | visite, grandi eventi | HTML | nuova |
| [Riccione](https://riccione.it/eventi-e-festival/) | Turismo | Riccione | concerti, festival, sport | HTML | nuova |
| [Cervia Turismo](https://www.turismo.comunecervia.it/it) | Turismo | Cervia, Milano Marittima | feste, natura, sport | HTML | nuova |
| [Turismo Forlivese](https://turismoforlivese.it/it/turismo-forlivese/) | Turismo | Forlì e colline | gusto, cultura | HTML | nuova |
| [Bagno di Romagna](https://www.bagnodiromagnaturismo.it/) | Turismo | Alto Savio | montagna, feste, terme | HTML | nuova |
| [Appennino Modenese](https://appenninomodenese.net/) | Turismo | montagna modenese | feste, neve, escursioni | HTML | nuova |
| [Visit Emilia](https://www.visitemilia.com/eventi) | Turismo | Parma, Piacenza, Reggio | castelli, gusto, Natale | HTML | nuova ⁴ |
| [Visit San Marino](https://www.visitsanmarino.com/) | Turismo | San Marino | feste medievali, concerti | HTML | nuova |
| [Cultura Bologna](https://www.culturabologna.it/agenda) | Cultura | Bologna | tutta l'agenda culturale | HTML | nuova |
| [Musei Bologna](https://www.museibologna.it/) | Musei | Bologna | mostre, visite, laboratori | HTML | nuova |
| [Flashgiovani](https://www.flashgiovani.it/) | Giovani | Bologna | corsi, musica, opportunità | HTML | nuova |
| [Ravenna Eventi](https://www.ravennaeventi.net/) | Agenda | Romagna | spettacoli, feste, sagre | HTML | nuova |
| [Zero](https://zero.eu/it/bologna/) | Agenda | Bologna | serate, concerti, arte | HTML | nuova |
| [Sagre in Romagna](https://www.sagreinromagna.it/) | Sagre | Romagna | sagre di paese | HTML | nuova |
| [SoloSagre](https://www.solosagre.it/) | Sagre | Italia | sagre, street food, mercati | HTML | nuova |
| [Itinerari nel Gusto](https://www.itinerarinelgusto.it/sagre-e-feste/emilia-romagna) | Sagre | Italia | sagre e feste, per provincia | dati | nuova |
| [Eventi e Sagre](https://www.eventiesagre.it/) | Sagre | Italia | sagre, mercatini, fiere | feed | scartata: molte schede vecchie |
| [Sagre Autentiche](https://sagreautentiche.it/) | Sagre | Italia | sagre | HTML | nuova |
| [Sagritaly](https://sagritaly.com/) | Sagre | Italia | sagre | HTML | nuova |
| [Pro Loco Emilia-Romagna](https://www.prolocoemiliaromagna.it/) | Sagre | tutta la regione | feste delle Pro Loco (pochi eventi online) | HTML | nuova |
| [Cose di Casa, mercatini](https://www.cosedicasa.com/mercatini/regione/emilia-romagna/mese/dicembre-2026) | Mercatini | Italia | antiquariato, vintage, usato | HTML | nuova |
| [Fiere del Fumetto](https://www.fieredelfumetto.it/) | Comics | Parma e altre città | fumetti, cosplay, giochi | dati | nuova |
| [Nerd Show](https://www.nerdshow.it/) | Comics | Bologna | fumetti, cosplay, videogiochi | HTML | nuova |
| [Riminicomix](https://www.riminicomix.it/) | Comics | Rimini | fumetti, cosplay | HTML | nuova |
| [Expo Elettronica](https://www.expoelettronica.it/) | Fiere | più città | elettronica, usato, collezionismo | HTML | nuova |
| [Cesena Fiera](https://www.cesenafiera.com/) | Fiere | Cesena | fiere, saloni | HTML | nuova |
| [Romagna Fiere](https://www.romagnafiere.it/romagnafiere/) | Fiere | Romagna | vintage, antiquariato, animali | HTML | nuova |
| [Piacenza Expo](https://www.piacenzaexpo.it/) | Fiere | Piacenza | fiere, collezionismo | HTML | nuova |
| [Ferrara Expo](https://www.ferraraexpo.com/) | Fiere | Ferrara | fiere | HTML | nuova |
| [IEG Expo](https://www.iegexpo.it/it/) | Fiere | Rimini | grandi fiere | HTML | nuova |
| [ERT](https://emiliaromagnateatro.com/) | Teatro | Bologna, Modena, Cesena, Cervia, Vignola | prosa | HTML | nuova |
| [ATER](https://www.ater.emr.it/it) | Teatro | tutta la regione | stagioni dei piccoli teatri | HTML | nuova |
| [Teatri di Piacenza](https://teatripiacenza.it/) | Teatro | Piacenza | opera, prosa, concerti | API | nuova |
| [Teatro Regio](https://teatroregioparma.it/) | Teatro | Parma | opera, concerti | HTML | nuova |
| [Teatro Due](https://www.teatrodue.org/) | Teatro | Parma | prosa | HTML | nuova |
| [Teatro Comunale di Modena](https://www.teatrocomunalemodena.it/) | Teatro | Modena | opera, danza, musical | HTML | nuova |
| [I Teatri](https://www.iteatri.re.it/) | Teatro | Reggio Emilia | opera, danza, prosa | HTML | nuova |
| [Teatro Comunale di Ferrara](https://www.teatrocomunaleferrara.it/) | Teatro | Ferrara | danza, prosa, famiglie | HTML | nuova |
| [Teatro Comunale di Bologna](https://www.tcbo.it/) | Teatro | Bologna | opera, sinfonica | HTML | nuova |
| [Teatro Alighieri](https://www.teatroalighieri.org/) | Teatro | Ravenna | opera, danza, prosa | HTML | nuova |
| [Ravenna Festival](https://www.ravennafestival.org/) | Musica | Ravenna | concerti, danza | HTML | nuova |
| [Teatro Galli](https://teatrogalli.it/) | Teatro | Rimini | opera, prosa | HTML | nuova |
| [Accademia Perduta](https://accademiaperduta.it/) | Teatro | Romagna | prosa, famiglie | HTML | nuova |
| [Teatro Socjale](https://www.teatrosocjale.it/eventi/) | Musica | Piangipane (RA) | concerti, cene | API | nuova |
| [Teatro dei Fluttuanti](https://www.teatrodeifluttuanti.com/) | Teatro | Argenta (FE) | prosa, musica | feed | nuova |
| [Estragon](https://www.estragon.it/it/) | Musica | Bologna | concerti | HTML | nuova |
| [Unipol Arena](https://www.unipolarena.it/) | Musica | Bologna | grandi concerti, sport | HTML | nuova |
| [Cineteca di Bologna](https://cinetecadibologna.it/) | Cinema | Bologna | film, rassegne, piazza | HTML | nuova |
| [Fondazione MAST](https://www.mast.org/) | Cultura | Bologna | mostre, incontri | HTML | nuova |
| [Fondazione Golinelli](https://www.fondazionegolinelli.it/) | Scienza | Bologna | laboratori, famiglie | HTML | nuova |
| [Gallerie Estensi](https://gallerie-estensi.beniculturali.it/) | Musei | Modena, Ferrara, Sassuolo | mostre, visite | HTML | nuova |
| [FAI](https://fondoambiente.it/eventi/) | Cultura | Italia | visite, giornate FAI | HTML | nuova |
| [CAI Emilia-Romagna](https://organizzazione.cai.it/gr-emilia-romagna/) | Natura | tutta la regione | escursioni, corsi | feed | nuova |
| [Foreste Casentinesi](https://www.parcoforestecasentinesi.it/it) | Natura | Appennino romagnolo | escursioni guidate | HTML | nuova |
| [Kid Pass](https://kidpass.it/) | Famiglie | Italia | attività per bambini | HTML | nuova |
| [Viaggiapiccoli](https://www.viaggiapiccoli.com/) | Famiglie | Emilia-Romagna | weekend con bambini | HTML | nuova |
| [FIDAL](https://www.fidal.it/calendario.php) | Sport | Italia | corse, atletica | feed | nuova |
| [UISP](https://www.uisp.it/emiliaromagna/) | Sport | tutta la regione | camminate, tornei, corsi | HTML | nuova |
| [Running.life](https://running.life/calendario-camminate/italia/emilia-romagna) | Sport | Europa | camminate, corse | dati | nuova |
| [GoTrail](https://gotrail.run/calendario-trail/italia/emilia-romagna) | Sport | Europa | trail | dati | nuova |
| [ASI](https://asifed.it/eventi/) | Motori | Italia | raduni di auto e moto d'epoca | HTML | nuova |
| [ART-ER](https://www.art-er.it/eventi/) | Formazione | tutta la regione | innovazione, impresa, incontri | HTML | nuova |

³ L'API è aperta, ma quasi nessuno di questi Comuni dichiara la licenza: da chiedere o confermare (Imola: CC BY-SA).

⁴ Due pagine che si contraddicono: le note legali dicono CC BY, la pagina copyright vieta la riproduzione.

### Ticino

| Sito | Categoria | Zona | Contenuti | Accesso | Stato |
|---|---|---|---|---|---|
| [ticino.ch](https://www.ticino.ch/it/cosa-fare/eventi) | Turismo | tutto il Ticino | feste, sagre, concerti, sport | HTML | nuova |
| [Ascona-Locarno](https://www.ascona-locarno.com/cosa-fare/eventi) | Turismo | Locarnese, valli | festival, mercati, feste | HTML | nuova |
| [Bellinzona e Valli](https://www.bellinzonaevalli.ch/) | Turismo | Bellinzonese, Blenio, Leventina | castelli, carnevali, montagna | HTML | nuova |
| [Mendrisiotto Turismo](https://www.mendrisiottoturismo.ch/) | Turismo | Mendrisiotto | sagre, vino, visite | HTML | nuova |
| [Guidle](https://www.guidle.com/it/eventi) | Agenda | Svizzera | eventi di Comuni e associazioni | HTML, dati con contratto | nuova |
| [tio.ch Agenda](https://www.tio.ch/agenda) | Agenda | tutto il Ticino | spettacoli, mostre, feste, per giorno | HTML | nuova |
| [inagenda.ch](https://inagenda.ch) | Agenda | tutto il Ticino | eventi inseriti dagli organizzatori; alimenta tio.ch, laRegione e altre tre testate | accordo da chiedere | nuova |
| [Ticinoperbambini](https://www.ticinoperbambini.ch/) | Famiglie | tutto il Ticino | attività per bambini e ragazzi | HTML | nuova |
| [Chiasso](https://www.chiasso.ch/) | Comune | Chiasso | eventi comunali | HTML | nuova |
| [Centro Culturale Chiasso](https://www.centroculturalechiasso.ch/) | Teatro | Chiasso | teatro, mostre, jazz | HTML | nuova |
| [Teatro Sociale](https://www.teatrosociale.ch/) | Teatro | Bellinzona | prosa, famiglie | HTML | nuova |
| [Teatro di Locarno](https://www.teatrodilocarno.ch/) | Teatro | Locarno | prosa | HTML | nuova |
| [OSI](https://www.osi.swiss/) | Musica | Lugano | concerti sinfonici | HTML | nuova |
| [Conservatorio](https://www.conservatorio.ch/it) | Musica | Lugano | concerti, spesso gratuiti | HTML | nuova |
| [JazzAscona](https://www.jazzascona.ch/) | Musica | Ascona | festival jazz | HTML | nuova |
| [Rabadan](https://rabadan.ch/) | Feste | Bellinzona | carnevale | HTML | nuova |
| [Biglietteria.ch](https://biglietteria.ch/) | Biglietti | Ticino | teatro, concerti, sport | HTML | nuova |
| [Petzi](https://www.petzi.ch/it/) | Musica | Svizzera | concerti nei club | HTML | nuova |
| [Fiera del Fumetto](https://www.fieradelfumetto.ch/) | Comics | Luganese | fumetti, cosplay | HTML | nuova |
| [Fortezza di Bellinzona](https://fortezzabellinzona.ch/) | Cultura | Bellinzona | castelli, rievocazioni, mostre | dati | nuova |
| [Monte Verità](https://www.monteverita.org/it/eventi) | Cultura | Ascona | conferenze, mostre | HTML | nuova |
| [Museo in Erba](https://museoinerba.com/) | Famiglie | Lugano | laboratori d'arte | API | nuova |
| [L'ideatorio](https://ideatorio.usi.ch/) | Scienza | Lugano | scienza per famiglie | HTML | nuova |
| [SUPSI](https://www.supsi.ch/eventi) | Formazione | Ticino | conferenze, corsi | HTML | nuova |
| [CAS Ticino](https://casticino.ch/) | Natura | Ticino | gite, montagna | HTML | nuova |
| [Pro Natura Ticino](https://www.pronatura-ti.ch/it) | Natura | Ticino | escursioni, natura | HTML | nuova |
| [ASTi](https://www.asti-ticino.ch/asti-new/) | Sport | Ticino | corse, staffette, orientamento | HTML | nuova |
| [Ticinowine](https://ticinowine.ch/) | Gusto | Ticino | cantine aperte, degustazioni | HTML | nuova |

## 🟠 Solo con permesso o uso non commerciale

Oggi l'app non guadagna; con pubblicità o abbonamenti queste sarebbero da togliere, salvo accordi.

| Sito | Categoria | Zona | Contenuti | Accesso | Stato |
|---|---|---|---|---|---|
| [Città di Lugano](https://www.lugano.ch/) | Comune | Lugano | eventi comunali | HTML, uso non commerciale | nuova |
| [Città di Locarno](https://www.locarno.ch/) | Comune | Locarno | eventi comunali | HTML, su richiesta e non commerciale | nuova |
| [Comuni ticinesi, stessa piattaforma](#comuni-per-piattaforma) | Comune | 18 siti | eventi comunali, mercati | HTML; note legali di Biasca e Minusio (lette il 2026-12-21): solo uso non commerciale, gli altri da leggere | nuova |
| [USI](https://www.usi.ch/it/notizie-eventi/eventi) | Formazione | Lugano, Mendrisio | conferenze, incontri | HTML, uso non commerciale | nuova |
| [Ticketmaster](https://developer.ticketmaster.com/) | Biglietti | Italia e Svizzera da provare | concerti, teatro, sport | API (chiave); il sito vieta la copia | nuova |

## ⛔ Vietano l'uso

Non si importano senza un accordo scritto: gli stessi eventi si prendono da chi li organizza (Comune, teatro, fiera).

| Sito | Categoria | Zona | Contenuti | Accesso | Stato |
|---|---|---|---|---|---|
| [BolognaToday, CesenaToday, RavennaToday…](https://citynews.it/termini-servizio) | Giornale | capoluoghi emiliano-romagnoli | agenda cittadina | vietati scraper e robot | scartata |
| [Bologna Welcome](https://www.bolognawelcome.com/it/informazioni/condizioni-di-utilizzo) | Turismo | Bologna e provincia | tutti gli eventi | vietata l'estrazione non autorizzata | scartata |
| [Virgilio](https://info.virgilio.it/note-legali/) | Agenda | Italia | eventi per città | vietata l'estrazione di dati | scartata |
| [Il Tacco di Bacco](https://iltaccodibacco.it/condizioni/) | Agenda | Italia | spettacoli, mostre, feste | solo uso personale | scartata |
| [AllEvents](https://allevents.in/conditions) | Agenda | mondo | eventi di ogni tipo | vietato lo scraping | scartata |
| [2night](https://www.2night.it/o/disclaimer.html) | Agenda | Italia | serate, locali | vietata la riproduzione | scartata |
| [Akiclub](https://www.akiclub.it/termini-di-servizio/) | Comics | Italia | fiere del fumetto, cosplay | vietata la copia | scartata |
| [Songkick](https://www.songkick.com/info/terms) | Musica | mondo | concerti | vietata la ripubblicazione | scartata |
| [Locomotiv Club](https://www.locomotivclub.it/) | Musica | Bologna | concerti | vietato lo scraping | scartata |
| [TicketOne](https://www.ticketone.it/help/terms/) | Biglietti | Italia | concerti, teatro, sport | vietati gli accessi automatici | scartata |
| [BolognaFiere, ModenaFiere](https://bolognafiere.it/disclaimer/) | Fiere | Bologna, Modena | fiere | vietata la copia | scartata |
| [Fiere di Parma](https://www.fiereparma.it/note-legali/) | Fiere | Parma | fiere, Mercanteinfiera | vietata la copia | scartata |
| [Autodromo di Imola](https://www.autodromoimola.it/termini-e-condizioni-di-utilizzo/) | Motori | Imola | gare, concerti | vietata la ripubblicazione | scartata |
| [Parks.it](https://www.parks.it/), [Parchi Romagna](https://www.parchiromagna.it/), [Parchi Bologna](https://www.enteparchi.bo.it/), [Parco Appennino](https://www.parcoappennino.it/) | Natura | parchi | escursioni guidate | robots.txt chiuso ai programmi | scartata |
| Castenaso, Pianoro, Malalbergo, Baricella, Misano Adriatico | Comune | 5 Comuni | eventi comunali | vietato lo scraping | scartata |
| [luganoeventi.ch](https://luganoeventi.ch/it/termini-condizioni/) | Agenda | Lugano | agenda della città, LongLake | vietato senza licenza scritta | scartata |
| [Lugano Region](https://www.luganoregion.com/it/corporate/legale) | Turismo | Luganese | feste, mercati, gite | diritti riservati, anche sulla banca dati | scartata |
| [laRegione](https://www.laregione.ch/impressum) | Giornale | Ticino | agenda | serve consenso esplicito | scartata |
| [Città di Mendrisio](https://mendrisio.ch/home.html) | Comune | Mendrisio | eventi comunali | serve consenso scritto | scartata |

## ❔ Da verificare

Condizioni non leggibili in automatico, sito che rifiuta i programmi, o nessun modo ufficiale di cercare gli eventi.

| Sito | Categoria | Zona | Contenuti | Accesso | Stato |
|---|---|---|---|---|---|
| [Madame Butterfly](https://www.madamebutterfly.it/) (con SuperMarket e Palax Arena) | Locali | Ferrara | serate, festival, feste; 10 date in calendario | dati (schema.org `Event`); `robots.txt` aperto, nessuna licenza: permesso da chiedere al gestore | nuova |
| [Eventbrite](https://www.eventbrite.it/d/italy--bologna/events/) | Biglietti | mondo | corsi, incontri, feste | ricerca pubblica tolta dall'API | nuova |
| [Meetup](https://www.meetup.com/it-it/) | Incontri | mondo | gruppi, hobby, lingue | condizioni da leggere | nuova |
| [DICE](https://dice.fm/browse/bologna) | Musica | Bologna, Milano | concerti, club | condizioni da leggere | nuova |
| [Resident Advisor](https://ra.co/events/it/bologna) | Musica | mondo | musica elettronica | rifiuta i programmi | nuova |
| [Bandsintown](https://www.bandsintown.com/) | Musica | mondo | concerti | rifiuta i programmi | nuova |
| [Vivaticket](https://www.vivaticket.com/it) | Biglietti | Italia | teatro, mostre, fiere | condizioni da leggere | nuova |
| [Ticketcorner](https://www.ticketcorner.ch/) | Biglietti | Svizzera | concerti, spettacoli, sport | condizioni da leggere | nuova |
| [AnimeClick](https://www.animeclick.it/fiere) | Comics | Italia | fiere, cosplay | rifiuta i programmi | nuova |
| [LAC](https://www.luganolac.ch/), [MASI](https://www.masilugano.ch/) | Cultura | Lugano | teatro, concerti, mostre | rifiutano i programmi (molti eventi sono già nell'agenda del Cantone) | nuova |
| [Locarno Film Festival](https://www.locarnofestival.ch/) | Cinema | Locarno | festival, rassegne | rifiuta i programmi | nuova |

## Lombardia

| Sito | Tipo | Zona | Eventi | Accesso | Stato |
|---|---|---|---|---|---|
| [Sagre e fiere su area pubblica](https://www.dati.lombardia.it/d/hs8z-dcey) | Sagre | tutta la regione | 462 eventi fino a gennaio 2028, più della metà nel Bresciano | API (CC0) | attiva |
| Comuni su Municipium | Comune | 112 Comuni (Brescia, Monza, Mantova, Crema, Treviglio, Vimercate, Voghera…) | mostre, teatro, musica, feste | HTML (CC BY 4.0) | attiva |
| Comuni con altri siti ³ | Comune | 74 Comuni (Pavia, Cremona, Codogno, Seriate, Asola…) | teatro, mostre, musica, feste | HTML (CC BY 4.0) | pronta |
| Visit Bergamo, Visit Brescia, Varese #DoYouLake | Turismo | Bergamo, Brescia, Varese | eventi turistici | nessuna licenza trovata, condizioni da leggere | nuova |
| YesMilano | Turismo | Milano | concerti, mostre, fiere | il sito rifiuta i programmi (403) | serve un permesso |
| Comune di Milano, open data | Comune | Milano | nessun elenco di eventi aggiornato | | scartata |
| in-lombardia.it ed E015 | Turismo | tutta la regione | eventi turistici | diritti riservati sul sito; E015 richiede l'adesione | da valutare con Leo |
| Ticketmaster | Biglietti | Milano, tutta Italia | concerti, sport, teatro | API con chiave; condizioni che limitano i guadagni, da leggere con attenzione | da valutare con Leo |

Municipium: controllati il 2026-12-22 i siti di 1.498 Comuni lombardi; 292 usano la piattaforma con la licenza, 112 avevano eventi.
Gli altri 180 ricontrollati il 2026-12-23: nessun evento, né futuro né recente, quindi restano fuori.

## Resto del Nord Italia

Lette le note legali e il `robots.txt` dei siti comunali uno per uno, il 2026-12-22: entrano solo quelli che scrivono
CC BY 4.0 "per qualsiasi fine, anche commerciale". L'elenco esatto è nel codice degli importatori (`opencity-towns.ts` e
`municipalities.ts`).

| Sito | Tipo | Zona | Eventi | Accesso | Stato |
|---|---|---|---|---|---|
| [Open Data Hub](https://opendatahub.com/) | Turismo | Alto Adige | 2177: concerti, sagre, sport, mercatini | API (CC0) | attiva |
| Comuni su OpenCity | Comune | 162 in Trentino, 6 in Veneto, 4 in Piemonte, 2 in Friuli, 1 in Liguria | 595: concerti, teatro, feste | API (CC BY 4.0) | attiva |
| Comuni su Municipium | Comune | 30 in Veneto, 13 in Piemonte, 8 in Liguria, 6 in Friuli, 1 in Trentino | mostre, teatro, feste | HTML (CC BY 4.0) | attiva |
| Comuni con altri siti ³ | Comune | 161 in Piemonte (Torino, Asti, Novara, Pinerolo…), 48 in Veneto, 29 in Liguria, 13 in Valle d'Aosta | teatro, mostre, musica, feste | HTML (CC BY 4.0) | pronta |
| [Piemonte Italia](https://www.piemonteitalia.eu) | Turismo | Piemonte | 674, con date e coordinate | HTML, nessuna licenza scritta | serve un permesso: la più utile per il Piemonte |
| [Eventi a Torino](https://eventi.comune.torino.it) | Comune | Torino | il calendario della Città | "Copyright": la licenza del sito principale non lo copre | serve un permesso |
| Turismo Torino, Visit Cuneese, Visit Genoa, La Mia Liguria, PromoTurismoFVG | Turismo | Piemonte, Liguria, Friuli | eventi turistici | nessuna licenza trovata, condizioni da leggere | nuova |
| VisitPiemonte, veneto.eu | Turismo | Piemonte, Veneto | eventi turistici | uso commerciale escluso o da autorizzare | serve un permesso |
| Visit Trentino | Turismo | Trentino | eventi turistici | uso vietato | per ultima |
| [Ministero della Cultura](https://cultura.gov.it/eventi/cerca-evento) | Cultura | tutta Italia, pochi al Nord | mostre, visite | HTML (CC BY 3.0) | da valutare |

³ Siti comunali su quattro prodotti: WordPress, CSI Piemonte, Siscom e Kibernetes. Il 2026-12-23 sono stati letti i siti di
3.543 Comuni: 1.805 hanno la licenza e `robots.txt` aperto, ma la maggior parte non pubblica eventi o usa un prodotto di cui
manca il lettore (ePublic, Drupal, MyCity: circa 60 Comuni con eventi). Senza licenza utilizzabile o chiusi ai programmi: Milano,
Venezia, Padova, Treviso, Trieste, Lodi, La Spezia. L'elenco dei Comuni letti è `town-websites.json` negli importatori.

## Resto della Svizzera

| Sito | Tipo | Zona | Eventi | Accesso | Stato |
|---|---|---|---|---|---|
| [Eventfrog](https://eventfrog.ch/) | Biglietti | tutti i Cantoni, soprattutto quelli tedeschi | 5860 nei prossimi due mesi: concerti, teatro, feste, sport. Fuori corsi e incontri | API (chiave) ² | attiva |
| Hinto (Bewegungsmelder, Konzerte Bern) | Cultura | Berna | concerti, teatro | dato per CC0 da [opendata.ch](https://opendata.ch/projects/open-event-data/), ma il sito rifiuta i programmi | serve una conferma |
| Guidle | Turismo | Svizzera centrale | eventi turistici | API solo con contratto | serve un permesso |
| Saiten, Thurgaukultur, culturoscoPe, Berner Kulturagenda | Cultura | San Gallo, Turgovia, Giura e Neuchâtel, Berna | agende culturali | condizioni da leggere | nuova |
| Agenda della Città di Ginevra | Cultura | Ginevra | eventi fermi a marzo 2025 | OpenAgenda, con chiave | da chiedere |

## Comuni per piattaforma

I Comuni emiliano-romagnoli sono 328. Quelli sulla stessa piattaforma si leggono con lo stesso importatore.

- **Plone** (49): Argelato, Bastiglia, Bentivoglio, Bibbiano, Bomporto, Borgo Tossignano, Budrio, Campegine, Camposanto, Canossa, Casalfiumanese, Castel Maggiore, Castel del Rio, Castelfranco Emilia, Castello d'Argile, Cavezzo, Cavriago, Dozza, Finale Emilia, Fiorano Modenese, Fontanelice, Formigine, Frassinoro, Galliera, Gattatico, Imola, Maranello, Medolla, Mirandola, Montecchio Emilia, Montefiorino, Mordano, Nonantola, Novellara, Palagano, Parma, Pieve di Cento, Ravarino, Reggio nell'Emilia, Rolo, Russi, San Cesario sul Panaro, San Giorgio di Piano, San Pietro in Casale, San Polo d'Enza, San Possidonio, San Prospero, Sant'Ilario d'Enza, Sassuolo.
- **OpenCity** (10): Alfonsine, Bagnacavallo, Bagnara di Romagna, Brescello, Conselice, Cotignola, Fusignano, Lugo, Massa Lombarda; fuori Sant'Agata sul Santerno, che nel `robots.txt` non apre l'API.
- **Municipium** (39): Alta Val Tidone, Baiso, Bellaria-Igea Marina, Borghi, Cadeo, Calendasco, Casalgrande, Castel San Giovanni, Castell'Arquato, Castellarano, Cattolica, Cento, Cervia, Comacchio, Cortemaggiore, Fontevivo, Forlì, Gambettola, Gatteo, Gossolengo, Gragnano Trebbiense, Gualtieri, Molinella, Monchio delle Corti, Piacenza, Piozzano, Reggiolo, Riccione, Rimini, Rio Saliceto, Rivergaro, Roccabianca, Rottofreno, Rubiera, San Mauro Pascoli, Sarmato, Scandiano, Tizzano Val Parma, Viano.
- **WordPress** (59): Albinea, Alto Reno Terme, Bagno di Romagna, Bondeno, Campagnola Emilia, Campogalliano, Carpi, Carpineti, Casina, Castel di Casio, Cesena, Collecchio, Copparo, Coriano, Correggio, Fabbrico, Fanano, Felino, Fidenza, Fontanellato, Goro, Guastalla, Jolanda di Savoia, Lagosanto, Lama Mocogno, Luzzara, Masi Torello, Mercato Saraceno, Mesola, Mondaino, Montechiarugolo, Montefiore Conca, Montiano, Pavullo nel Frignano, Poggio Renatico, Pontenure, Poviglio, Quattro Castella, Ravenna, Riva del Po, Sala Baganza, Saludecio, San Clemente, San Martino in Rio, San Secondo Parmense, Sarsina, Serramazzoni, Soliera, Terre del Reno, Toano, Traversetolo, Tresignana, Ventasso, Verghereto, Verucchio, Vetto, Vezzano sul Crostolo, Villa Minozzo, Voghiera.
- **Lepida** (69): Albareto, Anzola dell'Emilia, Bedonia, Bertinoro, Bologna, Bore, Borgo Val di Taro, Brisighella, Calderara di Reno, Calestano, Camugnano, Casalecchio di Reno, Casola Valsenio, Castel Bolognese, Castel d'Aiano, Castelnuovo Rangone, Castelvetro di Modena, Castiglione dei Pepoli, Castrocaro Terme e Terra del Sole, Civitella di Romagna, Colorno, Compiano, Corniglio, Crevalcore, Dovadola, Faenza, Forlimpopoli, Fornovo di Taro, Gaggio Montano, Galeata, Grizzana Morandi, Guiglia, Langhirano, Marano sul Panaro, Marzabotto, Meldola, Modigliana, Monte San Pietro, Montese, Monzuno, Neviano degli Arduini, Noceto, Palanzano, Pellegrino Parmense, Portico e San Benedetto, Predappio, Premilcuore, Riolo Terme, Rocca San Casciano, Sala Bolognese, Salsomaggiore Terme, San Benedetto Val di Sambro, San Giovanni in Persiceto, Sant'Agata Bolognese, Santa Sofia, Savignano sul Panaro, Sissa Trecasali, Solarolo, Spilamberto, Tornolo, Torrile, Tredozio, Valmozzola, Valsamoggia, Varsi, Vergato, Vignola, Zocca, Zola Predosa.
- **Altre piattaforme** (62): Agazzano, Alseno, Argenta, Bagnolo in Piano, Bardi, Berceto, Besenzone, Bettola, Bobbio, Boretto, Busseto, Cadelbosco di Sopra, Caorso, Castel San Pietro Terme, Casteldelci, Castelnovo di Sotto, Cerignale, Cesenatico, Coli, Corte Brugnatella, Farini, Ferrara, Ferriere, Fiscaglia, Fiumalbo, Gazzola, Gropparello, Longiano, Medesano, Medicina, Minerbio, Monghidoro, Montecreto, Morciano di Romagna, Morfasso, Novafeltria, Ostellato, Ottone, Pianello Val Tidone, Pievepelago, Podenzano, Polesine Zibello, Polinago, Ponte dell'Olio, Portomaggiore, Riolunato, Roncofreddo, San Giorgio Piacentino, San Leo, San Pietro in Cerro, Sant'Agata Feltria, Savignano sul Rubicone, Sestola, Solignano, Soragna, Sorbolo Mezzani, Talamello, Terenzo, Travo, Vernasca, Vigolzone, Zerba.
- **Vietano lo scraping** (5): Baricella, Castenaso, Malalbergo, Misano Adriatico, Pianoro.
- **Da trovare o non raggiungibili** (35): Borgonovo Val Tidone, Carpaneto Piacentino, Castel Guelfo di Bologna, Castelnovo ne' Monti, Castelvetro Piacentino, Codigoro, Concordia sulla Secchia, Fiorenzuola d'Arda, Gemmano, Granarolo dell'Emilia, Lesignano de' Bagni, Lizzano in Belvedere, Loiano, Lugagnano Val d'Arda, Maiolo, Modena, Montegridolfo, Monterenzio, Montescudo-Monte Colombo, Monticelli d'Ongina, Novi di Modena, Ozzano dell'Emilia, Pennabilli, Poggio Torriana, Prignano sulla Secchia, San Felice sul Panaro, San Giovanni in Marignano, San Lazzaro di Savena, Santarcangelo di Romagna, Sasso Marconi, Sogliano al Rubicone, Varano de' Melegari, Vigarano Mainarda, Villanova sull'Arda, Ziano Piacentino.

Ticino, stessa piattaforma: Agno, Arbedo-Castione, Ascona, Balerna, Bellinzona, Biasca, Bioggio, Capriasca, Collina d'Oro, Faido, Gambarogno, Losone, Massagno, Minusio, Morcote, Muralto, Tenero-Contra, Vezia. Gli altri Comuni ticinesi sono da controllare.
