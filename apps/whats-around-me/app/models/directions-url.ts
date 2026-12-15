/** Google Maps directions to a point, from wherever the person is (Maps asks for the starting point itself). */
export function directionsUrl({ latitude, longitude }: { latitude: number; longitude: number }): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
}
