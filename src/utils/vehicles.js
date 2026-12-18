import { parseAvailability, CHARGEN_MAX_AVAILABILITY } from './cyberware';

// Reasons an SR3 vehicle or drone can't be bought right now. At character creation nothing
// with Availability above 8 may be bought (SR3 p. 60); the Availability toggle turns this off.
// Codes with no number ("-", "NA") aren't checked here.
export function vehicleAddProblems(vehicle, { edition = 'SR3', chargen = false, enforceAvailability = true } = {}) {
  if (edition !== 'SR3' || !chargen || !enforceAvailability || !vehicle) return [];
  const avail = parseAvailability(vehicle.Availability);
  if (avail != null && avail > CHARGEN_MAX_AVAILABILITY) {
    return [`Availability ${vehicle.Availability} is above ${CHARGEN_MAX_AVAILABILITY}, the limit at character creation (SR3 p. 60).`];
  }
  return [];
}
