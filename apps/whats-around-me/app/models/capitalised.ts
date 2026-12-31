/**
 * The first letter as a capital, so every event reads the same however it was typed. Only when the text starts with a
 * letter, or with a quote or bracket before it: "10 anni" stays as it is.
 */
export function capitalised(text: string): string {
  return text.replace(/^([\p{P}\p{S}\s]*)(\p{Ll})/u, (_, before: string, letter: string) => before + letter.toUpperCase());
}
