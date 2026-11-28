export interface Coordinates {
  latitude: number;
  longitude: number;
}

/** A place the user is looking around: a town typed in the search bar or the device position. */
export interface Location extends Coordinates {
  /** Readable name ("Cesena, Emilia-Romagna, Italia"); empty when unknown. */
  name: string;
}
