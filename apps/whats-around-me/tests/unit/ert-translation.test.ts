import { describe, expect, it } from "vitest";

import type { ErtEvent } from "../../app/services/events/providers/emilia-romagna-tourism/api-types";
import { withTranslation } from "../../app/services/events/providers/emilia-romagna-tourism/ert-translation";

const italian: ErtEvent = {
  id: 18612,
  permalink: "https://stage.emiliaromagnaturismo.it/it/eventi/castello-di-rivalta-natale-capodanno",
  scaduto: 0,
  status: 1,
  title: "Natale e Capodanno al Castello di Rivalta",
  subtitle: "Un Natale speciale tra le mura del Castello",
  excerpt: "Il Castello di Rivalta immerso in un piccolo borgo",
  times: { friendly_text: "dalle 10:00" },
  dates: { from: "2026-12-01", to: "2027-01-06" },
};

describe("withTranslation", () => {
  it("uses the translated texts and page, keeping dates and everything else", () => {
    const english = {
      ...italian,
      title: "New Year's Eve at Rivalta Castle",
      subtitle: "Christmas and New Year's Eve at the castle",
      excerpt: "Rivalta Castle, immersed in its small borough",
      permalink: "https://stage.emiliaromagnaturismo.it/en/events/rivalta-castle-new-years-eve",
      times: { friendly_text: "from 10:00" },
      dates: { from: "1999-01-01", to: "1999-01-02" },
    };
    expect(withTranslation(italian, english)).toEqual({
      ...italian,
      title: english.title,
      subtitle: english.subtitle,
      excerpt: english.excerpt,
      permalink: english.permalink,
      times: { friendly_text: "from 10:00" },
    });
  });

  it("keeps the Italian text where the translation is empty or missing", () => {
    const partial = { ...italian, title: "  ", subtitle: null, excerpt: "In English", times: { friendly_text: "" } };
    const result = withTranslation(italian, partial);
    expect(result.title).toBe(italian.title);
    expect(result.subtitle).toBe(italian.subtitle);
    expect(result.excerpt).toBe("In English");
    expect(result.times).toEqual(italian.times);
    expect(withTranslation(italian, undefined)).toBe(italian);
  });
});
