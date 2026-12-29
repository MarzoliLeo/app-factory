// The texts of the town pages, the ones Google shows. Part of messages.ts (t.towns).

import type { Topic } from "../models/town-page";

const count = (events: number) => (events === 1 ? "1 evento" : `${events} eventi`);
/** "ad Asti", "a Lugano". */
const at = (town: string) => `${/^a/i.test(town) ? "ad" : "a"} ${town}`;

export const townsIt = {
  title: {
    all: (town: string) => `Eventi ${at(town)}`,
    today: (town: string) => `Eventi ${at(town)} oggi`,
    weekend: (town: string) => `Eventi ${at(town)} questo weekend`,
    exhibitions: (town: string) => `Mostre ${at(town)}`,
    music: (town: string) => `Concerti e musica ${at(town)}`,
    theatre: (town: string) => `Teatro ${at(town)}`,
    family: (town: string) => `Eventi per famiglie ${at(town)}`,
    free: (town: string) => `Eventi gratis ${at(town)}`,
  } satisfies Record<Topic, (town: string) => string>,
  intro: (events: number, town: string, dates: string, kinds: string) =>
    `${count(events)} ${at(town)} e dintorni, ${dates}${kinds ? `: ${kinds}` : ""}. Con luogo, distanza e mappa. L'elenco si aggiorna ogni notte.`,
  none: (town: string) => `Per ora non conosciamo eventi di questo tipo ${at(town)}. L'elenco si aggiorna ogni notte: intanto guarda gli altri qui sotto.`,
  seeAll: (town: string) => `Vedi tutti gli eventi ${at(town)}`,
  inTown: (town: string) => `Altro ${at(town)}`,
  near: (town: string) => `Vicino ${at(town)}`,
  topics: { all: "Tutti", today: "Oggi", weekend: "Weekend", exhibitions: "Mostre", music: "Musica", theatre: "Teatro", family: "Per famiglie", free: "Gratis" } satisfies Record<Topic, string>,
};

export type TownMessages = typeof townsIt;

export const townsEn: TownMessages = {
  title: {
    all: (town) => `Events in ${town}`,
    today: (town) => `Events in ${town} today`,
    weekend: (town) => `Events in ${town} this weekend`,
    exhibitions: (town) => `Exhibitions in ${town}`,
    music: (town) => `Concerts and music in ${town}`,
    theatre: (town) => `Theatre in ${town}`,
    family: (town) => `Family events in ${town}`,
    free: (town) => `Free events in ${town}`,
  },
  intro: (events, town, dates, kinds) =>
    `${events === 1 ? "1 event" : `${events} events`} in and around ${town}, ${dates}${kinds ? `: ${kinds}` : ""}. With place, distance and map. The list is updated every night.`,
  none: (town) => `We know of no events of this kind in ${town} for now. The list is updated every night: meanwhile, see the others below.`,
  seeAll: (town) => `See all the events in ${town}`,
  inTown: (town) => `More in ${town}`,
  near: (town) => `Near ${town}`,
  topics: { all: "All", today: "Today", weekend: "Weekend", exhibitions: "Exhibitions", music: "Music", theatre: "Theatre", family: "For families", free: "Free" },
};
