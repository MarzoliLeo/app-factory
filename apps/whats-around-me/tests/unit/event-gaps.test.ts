import { describe, expect, it } from "vitest";

import type { Event } from "../../app/models/event";
import { eventGaps, hasExactPlace } from "../../app/models/event-gaps";
import { reminderEmail } from "../../app/services/mail/reminder-email";

const fair: Event = {
  id: "regional-fairs:2027-039010-carnevale-dei-ragazzi",
  title: "Carnevale dei Ragazzi",
  description: null,
  category: "celebration",
  firstDay: "2027-02-07",
  lastDay: "2027-02-07",
  days: [],
  openingHours: null,
  venueName: null,
  address: "Faenza",
  latitude: 44.2857,
  longitude: 11.8833,
  edition: null,
  suggestedCompany: ["everyone"],
  image: null,
  source: { provider: "regional-fairs", url: "https://wwwservizi.regione.emilia-romagna.it/sagre/note.asp" },
};
const complete: Event = {
  ...fair,
  openingHours: "17:00–19:00",
  venueName: "Teatro Masini",
  source: { ...fair.source, provider: "municipium-forli" },
};

describe("eventGaps", () => {
  it("tells what the register of fairs does not say", () => expect(eventGaps(fair)).toEqual(["duration", "times", "place"]));
  it("finds nothing missing in a complete event", () => expect(eventGaps(complete)).toEqual([]));
});

describe("hasExactPlace", () => {
  it.each(["Faenza", "Castelnovo ne' Monti", "Reggio nell'Emilia", "20900 Monza MB, Italia", "8001 Zürich", null])("only a town: %s", (address) => {
    expect(hasExactPlace({ venueName: null, address })).toBe(false);
  });
  it.each(["Piazza Cavalli Piacenza", "Viale Pubblico Passeggio, Piacenza PC, Italia", "Corso Garibaldi Piacenza", "Lido 3, Cervia", "Bahnhofstrasse, Chur", "Rue du Rhône, Genève"])(
    "a place: %s",
    (address) => expect(hasExactPlace({ venueName: null, address })).toBe(true),
  );
});

describe("reminder email", () => {
  const email = (event: Event) =>
    reminderEmail({ email: "a@example.com", locale: "it", event, day: event.firstDay } as Parameters<typeof reminderEmail>[0], "2027-02-06", "https://example.com").text;

  it("says what is missing and that directions lead to the centre", () => {
    expect(email(fair)).toContain("La fonte non indica durata, orari e luogo esatto. Controlla la pagina ufficiale prima di andare.");
    expect(email(fair)).toContain("Indicazioni per il centro: ");
  });
  it("adds nothing when all is known", () => {
    expect(email(complete)).not.toContain("non indica");
    expect(email(complete)).toContain("Indicazioni: ");
  });
});
