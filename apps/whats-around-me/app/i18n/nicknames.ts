// How a review is signed: accounts have no name, so each gets a nickname out of its number (models/event-review.ts,
// authorNumber), always the same one. The two languages have the same animals and moods in the same places. In Italian
// they are all feminine, so any mood goes with any animal. A list that changes, changes everybody's nickname.

export interface Nickname {
  name: string;
  initials: string;
}

const ANIMALS = {
  it: ["Volpe", "Lontra", "Civetta", "Tartaruga", "Farfalla", "Giraffa", "Zebra", "Tigre", "Lince", "Marmotta", "Rondine", "Aquila", "Cicogna", "Gazzella", "Libellula", "Lepre", "Coccinella", "Renna", "Antilope", "Pantera"],
  en: ["Fox", "Otter", "Owl", "Turtle", "Butterfly", "Giraffe", "Zebra", "Tiger", "Lynx", "Marmot", "Swallow", "Eagle", "Stork", "Gazelle", "Dragonfly", "Hare", "Ladybird", "Reindeer", "Antelope", "Panther"],
};
const MOODS = {
  it: ["curiosa", "allegra", "gentile", "serena", "vivace", "solare", "sognante", "coraggiosa", "gioiosa", "paziente", "brillante", "sincera", "audace", "tranquilla", "elegante", "festosa", "veloce", "saggia", "felice", "attenta"],
  en: ["Curious", "Cheerful", "Kind", "Serene", "Lively", "Sunny", "Dreamy", "Brave", "Joyful", "Patient", "Bright", "Sincere", "Bold", "Calm", "Elegant", "Festive", "Swift", "Wise", "Happy", "Careful"],
};
/** Two digits, from 10 to 99: two people with the same animal and mood are still two. */
const NUMBERS = 90;

export function nickname(author: number, locale: "it" | "en"): Nickname {
  const animals = ANIMALS[locale];
  const moods = MOODS[locale];
  const animal = animals[author % animals.length];
  const rest = Math.floor(author / animals.length);
  const mood = moods[rest % moods.length];
  const number = 10 + (Math.floor(rest / moods.length) % NUMBERS);
  const words = locale === "it" ? [animal, mood] : [mood, animal];
  return { name: `${words.join(" ")} ${number}`, initials: words.map((word) => word[0].toUpperCase()).join("") };
}
