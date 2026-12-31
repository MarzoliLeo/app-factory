import { describe, expect, it } from "vitest";

import { capitalised } from "../../app/models/capitalised";
import { matchesWords } from "../../app/models/search-text";
import { ownIllustration } from "../../app/services/illustrations/illustration-picker";

describe("capitalised", () => {
  it.each([
    ["festa in piazza", "Festa in piazza"],
    ["élite dance", "Élite dance"],
    ['"notte bianca" in centro', '"Notte bianca" in centro'],
    ["10 anni insieme", "10 anni insieme"],
    ["FESTA grande", "FESTA grande"],
    ["", ""],
  ])("%s", (typed, shown) => expect(capitalised(typed)).toBe(shown));
});

describe("matchesWords", () => {
  const texts = ["Fête de la Musique", null, "Piazza Grande, Locarno"];
  it("finds every word, in any order, without accents or capitals", () => {
    expect(matchesWords("locarno fete", texts)).toBe(true);
    expect(matchesWords("fete lugano", texts)).toBe(false);
  });
  it("finds everything when nothing is typed", () => expect(matchesWords("  ", texts)).toBe(true));
});

describe("ownIllustration", () => {
  it("is of the event's type, and the same every time", () => {
    const event = { id: "organiser:1", category: "music" as const };
    expect(ownIllustration(event)).toMatch(/^music\/paper-/);
    expect(ownIllustration(event)).toBe(ownIllustration({ ...event }));
  });
});
