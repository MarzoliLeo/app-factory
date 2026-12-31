/** Without accents and capitals: "Fête" is found by typing "fete". */
export function plainText(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** True when every word typed is somewhere in the texts, in any order. */
export function matchesWords(typed: string, texts: (string | null | undefined)[]): boolean {
  const where = plainText(texts.filter(Boolean).join(" "));
  return plainText(typed)
    .split(/\s+/)
    .every((word) => where.includes(word));
}
