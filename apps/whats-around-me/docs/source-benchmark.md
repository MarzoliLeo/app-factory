# Confronto tra le fonti

Approvato da Leo il 2026-12-22, "per ora": pesi e KPI si rivedono con i dati veri.

Serve a rispondere a una domanda: **questa fonte merita di restare?** Un voto da 0 a 100 per fonte, fatto di quattro parti.

## I KPI

| Parte | Peso | KPI | Da dove viene |
|---|---|---|---|
| **Interesse** | 40 | aperture ogni 100 eventi in catalogo; azioni ogni 100 aperture (salvato, sito dell'evento, indicazioni) | `source_engagement` |
| **Contributo** | 25 | eventi nuovi al mese; quota di eventi che solo lei ha (non doppioni); varietà dei tipi di evento | `event`, `import_run` |
| **Qualità** | 20 | quanti eventi hanno luogo esatto, orari, descrizione, prezzo; giorni di anticipo con cui li pubblica | `event` |
| **Affidabilità** | 15 | import riusciti; giorni dall'ultimo evento nuovo | `import_run` |

Fuori dal voto, mostrati accanto: **licenza** (senza permesso una fonte esce, qualunque voto abbia) e **lavoro a mano**
che richiede (`manual_task`).

Perché l'interesse pesa di più: una fonte con mille eventi che nessuno apre occupa posto nella lista e basta.

## Come leggerlo senza sbagliare

- Si confrontano fonti della **stessa zona**: se quasi tutti cercano in Romagna, il Ticino avrà poche aperture senza colpa.
- I Comuni sulla stessa piattaforma contano come un gruppo, apribile per vedere ogni Comune.
- L'interesse vale solo da **100 aperture** in poi; prima la pagina scrive "dati insufficienti" e non dà il voto.
- **Tenere** da 60 in su, **osservare** da 35 a 59, **rivalutare** sotto 35 per due mesi di fila. La pagina consiglia,
  decide Leo: nessuna fonte si spegne da sola.

I pesi e le soglie sono un punto di partenza ragionato, non una misura: si correggono dopo i primi due mesi di dati veri.

## Come funziona

1. **Il conteggio** (online): il browser avvisa `POST /engagement` quando si apre un evento o si tocca salva, sito
   dell'evento o indicazioni, una volta per evento e azione a ogni caricamento della pagina. L'account revisore non conta.
2. **La tabella `source_engagement`**: una riga per fonte e giorno (UTC) con quattro contatori. Nessun utente, indirizzo
   IP o cookie: solo totali. Righe tenute 13 mesi (`DatabaseCleanup`).
3. **Il calcolo**: `SourceBenchmark` legge `event`, `import_run` e `source_engagement` quando serve; pesi, soglie e
   valori da punteggio pieno stanno in `app/models/source-score.ts`. L'interesse guarda gli ultimi 60 giorni; gli eventi
   nuovi al mese si dicono solo dopo 7 giorni di import, senza contare il primo, che porta tutto il catalogo.
4. **La pagina `/admin/sources`** (da fare): voce nel menu account visibile solo a chi è in `REVIEWER_EMAILS`; per tutti
   gli altri non esiste (404), come `/review`. La grafica la sceglie Leo tra tre proposte.

## Prima misura (2026-12-22, senza l'interesse)

| Fonte | Eventi | Doppioni | Tipi | Descrizione | Orari | Prezzo | Luogo preciso | Prossimi 14 giorni |
|---|---|---|---|---|---|---|---|---|
| Fiere Emilia-Romagna | 386 | 1 | 3 | 0% | 0% | 0% | 0% | 7 |
| Agenda culturale Ticino | 313 | 1 | 6 | 100% | 52% | 45% | da misurare | 143 |
| Emilia-Romagna Turismo | 192 | 0 | 10 | 100% | 11% | 86% | da misurare | 153 |
| 35 Comuni Municipium | 192 | 3 | 9 | 0% | 59% | 49% | 92% | 101 |
| Eventfrog | 36 | 0 | 7 | 100% | 56% | 64% | 100% | 4 |
