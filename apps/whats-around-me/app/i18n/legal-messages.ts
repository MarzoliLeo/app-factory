// The short texts around the legal pages. Part of messages.ts (t.legal); the pages themselves are in i18n/legal.

export const legalIt = {
  terms: "Condizioni d'uso",
  privacy: "Privacy",
  updated: (day: string) => `In vigore dal ${day}`,
  /** Before paying: between the parts go the links to the two pages. */
  accept: ["Ho letto e accetto le ", "Condizioni d'uso", " e ho letto la pagina ", "Privacy", ". Chiedo che Pro parta subito."],
  acceptMissing: "Per continuare serve la tua conferma.",
  signUp: ["Creando un account accetti le ", "Condizioni d'uso", ". Come usiamo i tuoi dati: ", "Privacy", "."],
};

export const legalEn: typeof legalIt = {
  terms: "Terms of use",
  privacy: "Privacy",
  updated: (day) => `In force since ${day}`,
  accept: ["I have read and accept the ", "Terms of use", " and I have read the ", "Privacy", " page. I ask for Pro to start right away."],
  acceptMissing: "We need your confirmation to continue.",
  signUp: ["By creating an account you accept the ", "Terms of use", ". How we use your data: ", "Privacy", "."],
};
