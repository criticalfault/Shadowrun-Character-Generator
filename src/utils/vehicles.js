import { parseAvailability, CHARGEN_MAX_AVAILABILITY } from './cyberware';

// Reasons an SR3 vehicle or drone can't be bought right now. At character creation nothing
// with Availability above 8 may be bought (SR3 p. 60); the Availability toggle turns this off.
// "NA" means Not Available: story vehicles a GM can hand out, not something players can buy,
// so they're blocked at creation too. "-" (no availability given) is treated the same once the
// vehicle costs over 1,000,000¥ (Dean's ruling): ships, subs, tanks, gunships and the like.
export const NO_AVAILABILITY_COST_LIMIT = 1000000;

export function isNotAvailable(availability) {
  return ['NA', 'N/A'].includes(String(availability ?? '').trim().toUpperCase());
}

function vehicleCost(vehicle) {
  const n = Number(String(vehicle?.['$Cost'] ?? '').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

export function isUnlistedOverLimit(vehicle) {
  return String(vehicle?.Availability ?? '').trim() === '-' && vehicleCost(vehicle) > NO_AVAILABILITY_COST_LIMIT;
}

export function vehicleAddProblems(vehicle, { edition = 'SR3', chargen = false, enforceAvailability = true } = {}) {
  if (edition !== 'SR3' || !chargen || !enforceAvailability || !vehicle) return [];
  if (isNotAvailable(vehicle.Availability)) {
    return ['Not Available (NA): a GM-only vehicle that can\'t be bought at character creation.'];
  }
  if (isUnlistedOverLimit(vehicle)) {
    return ['No Availability listed and over 1,000,000¥: a GM-only vehicle that can\'t be bought at character creation.'];
  }
  const avail = parseAvailability(vehicle.Availability);
  if (avail != null && avail > CHARGEN_MAX_AVAILABILITY) {
    return [`Availability ${vehicle.Availability} is above ${CHARGEN_MAX_AVAILABILITY}, the limit at character creation (SR3 p. 60).`];
  }
  return [];
}
