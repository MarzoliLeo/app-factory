# Confronto tra le fonti

> **Proposta del 2026-12-22, da approvare da Leo.** Niente di questa pagina è costruito: né la tabella, né la raccolta
> dei dati, né la pagina riservata.

Serve a rispondere a una domanda: **questa fonte merita di restare?** Un voto da 0 a 100 per fonte, fatto di quattro parti.

## I KPI

| Parte | Peso | KPI | Da dove viene |
|---|---|---|---|
| **Interesse** | 40 | aperture ogni 100 eventi in catalogo; azioni ogni 100 aperture (salvato, sito dell'evento, indicazioni) | tabella nuova |
| **Contributo** | 25 | eventi nuovi al mese; quota di eventi che solo lei ha (non doppioni); varietà dei tipi di evento; Comuni coperti | `event`, `import_run` |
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

## Che cosa serve costruire

1. **Una tabella**, `source_engagement`: una riga per fonte e giorno con quattro contatori (aperti, salvati, sito
   dell'evento, indicazioni). Nessun utente, indirizzo IP o cookie: solo totali. Righe tenute 13 mesi.
2. **Il conteggio**: il browser manda un segnale quando si apre un evento o si tocca un'azione. Una scrittura per
   azione, nessun rallentamento. L'account revisore non conta.
3. **La pagina `/admin/sources`**, con la voce nel menu account visibile solo a chi è in `REVIEWER_EMAILS`; per tutti
   gli altri non esiste (404), come `/review`. La grafica si sceglie tra tre proposte.

Il resto si calcola al momento da tabelle che ci sono già. Il registro degli import dura 30 giorni, come oggi.

## Prima misura (2026-12-22, senza l'interesse)

| Fonte | Eventi | Doppioni | Tipi | Descrizione | Orari | Prezzo | Luogo preciso | Prossimi 14 giorni |
|---|---|---|---|---|---|---|---|---|
| Fiere Emilia-Romagna | 386 | 1 | 3 | 0% | 0% | 0% | 0% | 7 |
| Agenda culturale Ticino | 313 | 1 | 6 | 100% | 52% | 45% | da misurare | 143 |
| Emilia-Romagna Turismo | 192 | 0 | 10 | 100% | 11% | 86% | da misurare | 153 |
| 35 Comuni Municipium | 192 | 3 | 9 | 0% | 59% | 49% | 92% | 101 |
| Eventfrog | 36 | 0 | 7 | 100% | 56% | 64% | 100% | 4 |
