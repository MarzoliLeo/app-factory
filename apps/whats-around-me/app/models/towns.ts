import type { Coordinates } from "./location";

/** A town with its own pages (/it/lugano): one address and one name per language. */
export interface Town extends Coordinates {
  /** In the address, the same in every language. */
  slug: string;
  name: { it: string; en: string };
}

/**
 * Ticino and northern Italy: the towns people type in Google. Not every village: neighbours would have the same events
 * under another name, which Google treats as copies. A new town is one more line here.
 */
export const TOWNS: readonly Town[] = [
  { slug: "lugano", name: { it: "Lugano", en: "Lugano" }, latitude: 46.01, longitude: 8.963 },
  { slug: "bellinzona", name: { it: "Bellinzona", en: "Bellinzona" }, latitude: 46.196, longitude: 9.024 },
  { slug: "locarno", name: { it: "Locarno", en: "Locarno" }, latitude: 46.166, longitude: 8.8 },
  { slug: "mendrisio", name: { it: "Mendrisio", en: "Mendrisio" }, latitude: 45.867, longitude: 8.983 },
  { slug: "chiasso", name: { it: "Chiasso", en: "Chiasso" }, latitude: 45.835, longitude: 9.032 },
  { slug: "ascona", name: { it: "Ascona", en: "Ascona" }, latitude: 46.15, longitude: 8.767 },
  { slug: "biasca", name: { it: "Biasca", en: "Biasca" }, latitude: 46.35, longitude: 8.967 },
  { slug: "airolo", name: { it: "Airolo", en: "Airolo" }, latitude: 46.533, longitude: 8.617 },
  { slug: "milano", name: { it: "Milano", en: "Milan" }, latitude: 45.467, longitude: 9.19 },
  { slug: "monza", name: { it: "Monza", en: "Monza" }, latitude: 45.584, longitude: 9.274 },
  { slug: "como", name: { it: "Como", en: "Como" }, latitude: 45.81, longitude: 9.086 },
  { slug: "varese", name: { it: "Varese", en: "Varese" }, latitude: 45.817, longitude: 8.833 },
  { slug: "lecco", name: { it: "Lecco", en: "Lecco" }, latitude: 45.853, longitude: 9.39 },
  { slug: "bergamo", name: { it: "Bergamo", en: "Bergamo" }, latitude: 45.695, longitude: 9.67 },
  { slug: "brescia", name: { it: "Brescia", en: "Brescia" }, latitude: 45.539, longitude: 10.22 },
  { slug: "cremona", name: { it: "Cremona", en: "Cremona" }, latitude: 45.133, longitude: 10.025 },
  { slug: "mantova", name: { it: "Mantova", en: "Mantua" }, latitude: 45.156, longitude: 10.791 },
  { slug: "pavia", name: { it: "Pavia", en: "Pavia" }, latitude: 45.185, longitude: 9.155 },
  { slug: "lodi", name: { it: "Lodi", en: "Lodi" }, latitude: 45.317, longitude: 9.5 },
  { slug: "sondrio", name: { it: "Sondrio", en: "Sondrio" }, latitude: 46.17, longitude: 9.87 },
  { slug: "torino", name: { it: "Torino", en: "Turin" }, latitude: 45.072, longitude: 7.678 },
  { slug: "asti", name: { it: "Asti", en: "Asti" }, latitude: 44.913, longitude: 8.194 },
  { slug: "alessandria", name: { it: "Alessandria", en: "Alessandria" }, latitude: 44.909, longitude: 8.644 },
  { slug: "cuneo", name: { it: "Cuneo", en: "Cuneo" }, latitude: 44.416, longitude: 7.553 },
  { slug: "novara", name: { it: "Novara", en: "Novara" }, latitude: 45.439, longitude: 8.615 },
  { slug: "vercelli", name: { it: "Vercelli", en: "Vercelli" }, latitude: 45.32, longitude: 8.411 },
  { slug: "biella", name: { it: "Biella", en: "Biella" }, latitude: 45.593, longitude: 8.02 },
  { slug: "verbania", name: { it: "Verbania", en: "Verbania" }, latitude: 45.935, longitude: 8.54 },
  { slug: "genova", name: { it: "Genova", en: "Genoa" }, latitude: 44.441, longitude: 8.893 },
  { slug: "la-spezia", name: { it: "La Spezia", en: "La Spezia" }, latitude: 44.11, longitude: 9.821 },
  { slug: "savona", name: { it: "Savona", en: "Savona" }, latitude: 44.336, longitude: 8.424 },
  { slug: "imperia", name: { it: "Imperia", en: "Imperia" }, latitude: 43.899, longitude: 8.004 },
  { slug: "sanremo", name: { it: "Sanremo", en: "Sanremo" }, latitude: 43.838, longitude: 7.767 },
  { slug: "aosta", name: { it: "Aosta", en: "Aosta" }, latitude: 45.749, longitude: 7.301 },
  { slug: "trento", name: { it: "Trento", en: "Trento" }, latitude: 46.061, longitude: 11.111 },
  { slug: "rovereto", name: { it: "Rovereto", en: "Rovereto" }, latitude: 45.865, longitude: 11.045 },
  { slug: "riva-del-garda", name: { it: "Riva del Garda", en: "Riva del Garda" }, latitude: 45.9, longitude: 10.82 },
  { slug: "bolzano", name: { it: "Bolzano", en: "Bolzano" }, latitude: 46.486, longitude: 11.349 },
  { slug: "merano", name: { it: "Merano", en: "Merano" }, latitude: 46.656, longitude: 11.182 },
  { slug: "bressanone", name: { it: "Bressanone", en: "Bressanone" }, latitude: 46.7, longitude: 11.684 },
  { slug: "venezia", name: { it: "Venezia", en: "Venice" }, latitude: 45.467, longitude: 12.346 },
  { slug: "verona", name: { it: "Verona", en: "Verona" }, latitude: 45.449, longitude: 11.002 },
  { slug: "vicenza", name: { it: "Vicenza", en: "Vicenza" }, latitude: 45.545, longitude: 11.554 },
  { slug: "padova", name: { it: "Padova", en: "Padua" }, latitude: 45.403, longitude: 11.883 },
  { slug: "treviso", name: { it: "Treviso", en: "Treviso" }, latitude: 45.664, longitude: 12.228 },
  { slug: "belluno", name: { it: "Belluno", en: "Belluno" }, latitude: 46.141, longitude: 12.219 },
  { slug: "rovigo", name: { it: "Rovigo", en: "Rovigo" }, latitude: 45.07, longitude: 11.795 },
  { slug: "trieste", name: { it: "Trieste", en: "Trieste" }, latitude: 45.664, longitude: 13.799 },
  { slug: "udine", name: { it: "Udine", en: "Udine" }, latitude: 46.064, longitude: 13.245 },
  { slug: "pordenone", name: { it: "Pordenone", en: "Pordenone" }, latitude: 45.954, longitude: 12.657 },
  { slug: "gorizia", name: { it: "Gorizia", en: "Gorizia" }, latitude: 45.944, longitude: 13.599 },
  { slug: "bologna", name: { it: "Bologna", en: "Bologna" }, latitude: 44.494, longitude: 11.343 },
  { slug: "modena", name: { it: "Modena", en: "Modena" }, latitude: 44.646, longitude: 10.926 },
  { slug: "parma", name: { it: "Parma", en: "Parma" }, latitude: 44.801, longitude: 10.328 },
  { slug: "reggio-emilia", name: { it: "Reggio Emilia", en: "Reggio Emilia" }, latitude: 44.698, longitude: 10.63 },
  { slug: "piacenza", name: { it: "Piacenza", en: "Piacenza" }, latitude: 45.053, longitude: 9.695 },
  { slug: "ferrara", name: { it: "Ferrara", en: "Ferrara" }, latitude: 44.837, longitude: 11.619 },
  { slug: "ravenna", name: { it: "Ravenna", en: "Ravenna" }, latitude: 44.416, longitude: 12.202 },
  { slug: "forli", name: { it: "Forlì", en: "Forlì" }, latitude: 44.223, longitude: 12.041 },
  { slug: "cesena", name: { it: "Cesena", en: "Cesena" }, latitude: 44.136, longitude: 12.242 },
  { slug: "rimini", name: { it: "Rimini", en: "Rimini" }, latitude: 44.059, longitude: 12.568 },
  { slug: "riccione", name: { it: "Riccione", en: "Riccione" }, latitude: 43.998, longitude: 12.647 },
  { slug: "faenza", name: { it: "Faenza", en: "Faenza" }, latitude: 44.286, longitude: 11.883 },
  { slug: "imola", name: { it: "Imola", en: "Imola" }, latitude: 44.353, longitude: 11.714 },
];

export function findTown(slug: string | undefined): Town | null {
  return TOWNS.find((town) => town.slug === slug) ?? null;
}
