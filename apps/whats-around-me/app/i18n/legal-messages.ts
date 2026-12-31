// The short texts around the legal pages. Part of messages.ts (t.legal); the pages themselves are in i18n/legal.

export const legalIt = {
  terms: "Condizioni d'uso",
  privacy: "Privacy",
  updated: (day: string) => `In vigore dal ${day}`,
  /** Under the button that pays: between the parts go the links to the two pages. */
  accept: ["Premendo il pulsante accetti le ", "Condizioni d'uso", " e chiedi che Pro parta subito. I tuoi dati: ", "Privacy", "."],
  signUp: ["Creando un account accetti le ", "Condizioni d'uso", ". Come usiamo i tuoi dati: ", "Privacy", "."],
};

export const legalEn: typeof legalIt = {
  terms: "Terms of use",
  privacy: "Privacy",
  updated: (day) => `In force since ${day}`,
  accept: ["By pressing the button you accept the ", "Terms of use", " and ask for Pro to start right away. Your data: ", "Privacy", "."],
  signUp: ["By creating an account you accept the ", "Terms of use", ". How we use your data: ", "Privacy", "."],
};
