/** What a promotional code gives: Pro, free, for this long. */
export const PROMOTION_DAYS = 30;
/** How many people can use the code in all: if it ends up in the wrong place, it stops by itself. */
export const PROMOTION_PEOPLE = 50;

/** hasPro: there is nothing to give. used: one free month per person. wait: too many wrong codes. finished: all taken. */
export type RedeemResult = "done" | "wrong" | "used" | "hasPro" | "wait" | "finished";

/** People type it as they like: small letters, spaces and dashes do not count. */
export function normalisedCode(typed: string): string {
  return typed.toUpperCase().replace(/[^A-Z0-9]/g, "");
}
