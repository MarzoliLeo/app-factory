import type { TravelEstimate } from "../../models/event-listing";

/**
 * Rough travel time from the straight-line distance, good enough to compare events.
 * Real routing (OpenRouteService) can replace this class later behind the same method.
 */
export class TravelTimeEstimator {
  /** Roads are not straight: average detour over the as-the-crow-flies distance. */
  private static readonly ROAD_DETOUR_FACTOR = 1.3;
  private static readonly MAX_WALKING_KM = 2.5;
  private static readonly WALKING_KMH = 4.8;
  private static readonly PARKING_MINUTES = 5;

  estimate(straightLineKm: number): TravelEstimate {
    const roadKm = straightLineKm * TravelTimeEstimator.ROAD_DETOUR_FACTOR;

    if (roadKm <= TravelTimeEstimator.MAX_WALKING_KM) {
      return { mode: "walking", minutes: Math.max(1, this.minutesAt(roadKm, TravelTimeEstimator.WALKING_KMH)) };
    }
    const drivingMinutes = this.minutesAt(roadKm, this.averageDrivingSpeed(roadKm));
    return { mode: "driving", minutes: drivingMinutes + TravelTimeEstimator.PARKING_MINUTES };
  }

  /** Short trips are mostly town streets, long ones mostly main roads. */
  private averageDrivingSpeed(roadKm: number): number {
    if (roadKm < 15) return 30;
    if (roadKm < 60) return 55;
    return 80;
  }

  private minutesAt(km: number, kmh: number): number {
    return Math.round((km / kmh) * 60);
  }
}
