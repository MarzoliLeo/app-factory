import type { SourceArea } from "../models/data-source";
import type { SourceScore } from "../models/source-score";
import type { Locale } from "./messages";

type Verdict = SourceScore["verdict"];

/** The words of the page /admin/sources: apart, because only the reviewer downloads them. */
const it = {
  coverageTitle: "Copertura",
  coverageInfo: "Un Comune è coperto se ha almeno un evento in arrivo. Il Comune di ogni evento è ricavato dall'indirizzo e dalla posizione: è una stima.",
  areas: { "emilia-romagna": "Emilia-Romagna", lombardy: "Lombardia", ticino: "Ticino" } as Record<SourceArea, string>,
  townsCovered: (covered: number, all: number) => `${covered} Comuni su ${all}`,
  eventsNow: "Eventi in arrivo",
  eventsSoon: "Nei prossimi 30 giorni",
  sourcesOn: "Fonti attive",
  sourcesOnHold: "Fonti pronte, in attesa",
  sitesToWrite: "Siti da contattare",
  sitesAnswered: "Hanno detto di sì",
  provinces: { "emilia-romagna": "Per provincia", lombardy: "Per provincia", ticino: "Per distretto" } as Record<SourceArea, string>,
  missing: (towns: number) => `${towns} senza eventi`,
  historyTitle: "Comuni coperti, nel tempo",
  historyInfo: "Salvati ogni mattina; l'ultima colonna è adesso. Una colonna piena vorrebbe dire tutti i Comuni.",
  trendTitle: "Eventi ricevuti dalle fonti, giorno per giorno",
  trendEmpty: "Nessun import finora.",
  roadTitle: "A che punto sono le fonti",
  roadInfo: (opened: number) => `Il voto va da 0 a 100 e arriva dopo ${opened} aperture: prima, un buon risultato sarebbe solo fortuna.`,
  stretches: { "too-early": "Alla partenza", reconsider: "Rivalutare, sotto 35", watch: "Osservare, da 35", keep: "Tenere, da 60" } as Record<Verdict, string>,
  verdicts: { "too-early": "Presto per dirlo", reconsider: "Rivalutare", watch: "Osservare", keep: "Tenere" } as Record<Verdict, string>,
  onHold: "In attesa",
  openedOf: (opened: number, all: number) => `${opened} aperture su ${all}`,
  noneHere: "Nessuna fonte",
  more: (sources: number) => `Altre ${sources}`,
  tableTitle: "I numeri di ogni fonte",
  columns: {
    source: "Fonte", total: "Voto", verdict: "Consiglio", interest: "Interesse", contribution: "Contributo", quality: "Qualità",
    reliability: "Affidabilità", events: "Eventi", towns: "Comuni", onlyHere: "Solo lei",
  },
  details: {
    openedPer100: "Aperture ogni 100 eventi", actionsPer100: "Azioni ogni 100 aperture", newPerMonth: "Eventi nuovi al mese",
    unique: "Eventi che ha solo lei", variety: "Varietà dei tipi di evento", place: "Con il luogo esatto", times: "Con gli orari",
    description: "Con la descrizione", price: "Con il prezzo", daysAhead: "Giorni di anticipo", importsOk: "Import riusciti",
    daysSinceNew: "Giorni dall'ultimo evento nuovo", licence: "Licenza",
  },
  members: (sites: number) => `I suoi ${sites} siti, con gli eventi di ognuno`,
  tasksTitle: "Lavoro a mano",
  due: (day: string) => `Entro il ${day}`,
  done: "Niente in programma",
};

const en: typeof it = {
  coverageTitle: "Coverage",
  coverageInfo: "A town is covered when it has at least one event to come. The town of each event is worked out from its address and position: it is an estimate.",
  areas: { "emilia-romagna": "Emilia-Romagna", lombardy: "Lombardy", ticino: "Ticino" },
  townsCovered: (covered, all) => `${covered} of ${all} towns`,
  eventsNow: "Events to come",
  eventsSoon: "In the next 30 days",
  sourcesOn: "Active sources",
  sourcesOnHold: "Sources ready, on hold",
  sitesToWrite: "Sites to contact",
  sitesAnswered: "Said yes",
  provinces: { "emilia-romagna": "By province", lombardy: "By province", ticino: "By district" },
  missing: (towns) => `${towns} without events`,
  historyTitle: "Towns covered, over time",
  historyInfo: "Saved every morning; the last column is now. A full column would mean every town.",
  trendTitle: "Events received from the sources, day by day",
  trendEmpty: "No imports so far.",
  roadTitle: "How far the sources have come",
  roadInfo: (opened) => `The score goes from 0 to 100 and comes after ${opened} openings: before that, a good result would only be luck.`,
  stretches: { "too-early": "At the start", reconsider: "Reconsider, under 35", watch: "Watch, from 35", keep: "Keep, from 60" },
  verdicts: { "too-early": "Too early to say", reconsider: "Reconsider", watch: "Watch", keep: "Keep" },
  onHold: "On hold",
  openedOf: (opened, all) => `${opened} of ${all} openings`,
  noneHere: "No sources",
  more: (sources) => `${sources} more`,
  tableTitle: "The numbers of each source",
  columns: {
    source: "Source", total: "Score", verdict: "Advice", interest: "Interest", contribution: "Contribution", quality: "Quality",
    reliability: "Reliability", events: "Events", towns: "Towns", onlyHere: "Only here",
  },
  details: {
    openedPer100: "Openings per 100 events", actionsPer100: "Actions per 100 openings", newPerMonth: "New events a month",
    unique: "Events only it has", variety: "Variety of kinds of event", place: "With the exact place", times: "With times",
    description: "With a description", price: "With the price", daysAhead: "Days in advance", importsOk: "Successful imports",
    daysSinceNew: "Days since the last new event", licence: "Licence",
  },
  members: (sites) => `Its ${sites} sites, with the events of each`,
  tasksTitle: "Work by hand",
  due: (day) => `By ${day}`,
  done: "Nothing planned",
};

export type MonitorMessages = typeof it;
export const monitorMessages: Record<Locale, MonitorMessages> = { it, en };
