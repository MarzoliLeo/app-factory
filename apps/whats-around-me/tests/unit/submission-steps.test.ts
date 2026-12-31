import { describe, expect, it } from "vitest";

import { detailsOf, readForm } from "../../app/models/submission-draft";
import { errorsOf, firstWrongStep, hashOf, stepAt } from "../../app/models/submission-steps";

describe("the questions of the form", () => {
  it("sends back to the first one with something wrong, among those asked", () => {
    const errors = { address: true, rights: true } as const;
    expect(firstWrongStep(errors)).toBe(2);
    expect(firstWrongStep(errors, 0, 2)).toBeNull();
    expect(firstWrongStep(errors, 3)).toBe(3);
    expect(errorsOf("details", errors)).toEqual({ rights: true });
  });

  it("has an address for each, and an unknown one is the first", () => {
    expect([0, 1, 2, 3].map(hashOf).map(stepAt)).toEqual([0, 1, 2, 3]);
    expect(stepAt("#other")).toBe(0);
  });
});

describe("the draft", () => {
  it("keeps what was written, not the declaration, and says nothing of what is missing", () => {
    const form = new FormData();
    for (const [name, value] of Object.entries({ title: "Festa", firstDay: "2027-01-23", admission: "paid", prices: "12 €", rights: "on", latitude: "", longitude: "" })) form.set(name, value);
    form.append("pictureOrder", "new");
    form.append("picture", new File(["x"], "picture.jpg"));
    const written = readForm(form);
    expect(written.fields).not.toHaveProperty("rights");
    expect(written).toMatchObject({ pictures: 1, files: [{ name: "picture.jpg" }] });
    const details = detailsOf(written);
    expect(details).toMatchObject({ title: "Festa", firstDay: "2027-01-23", admission: { kind: "paid", prices: "12 €" }, adultsOnly: false });
    expect(details.latitude).toBeUndefined();
    expect(details.category).toBeUndefined();
  });
});
