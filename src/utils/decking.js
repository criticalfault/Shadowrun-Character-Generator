// SR3 decking rules shared by the Decking tab.
// Sources: Shadowrun, Third Edition (SR3) pp. 206-207, 223, 304; The Matrix (Matrix) pp. 18-20, 24, 167.
import { parseAvailability, CHARGEN_MAX_AVAILABILITY } from './cyberware';

const int = (v) => parseInt(v, 10) || 0;

// Low-end cyberterminals (Matrix p. 167) run a cold ASIST: no Response Increase, no pure-DNI
// speed bonus and no Hacking Pool (Matrix p. 18). Programs on them run at -1 rating (SR3 p. 208).
export const isCyberterminal = (deck) => !!deck?.Cyberterminal;

// Response Increase: at most 3, and no more than MPCP / 4 rounded down (SR3 p. 207).
export const responseIncreaseCap = (mpcp) => Math.min(3, Math.floor(int(mpcp) / 4));

/**
 * Matrix stats for a deck (SR3 p. 207, 223; Matrix pp. 18-20, 24).
 * intelligence / reaction: the decker's natural ratings. Physical Reaction boosts (wired reflexes,
 * magic) don't count in the Matrix (SR3 p. 223); a pure-DNI user uses Intelligence (Matrix p. 18).
 */
export function matrixStats(deck, { intelligence = 0, reaction = 0 } = {}) {
  const mpcp = int(deck?.Persona);
  const ri = int(deck?.['Response Increase']);
  const riCap = responseIncreaseCap(mpcp);
  const hot = !isCyberterminal(deck);
  const effectiveRI = hot ? Math.min(ri, riCap) : 0;
  const hackingPool = hot ? Math.floor((mpcp + int(intelligence)) / 3) : 0;
  // Pure DNI with a hot ASIST: +2 Reaction and +1D6 (Matrix p. 18). Each RI level: +2 and +1D6.
  // Total speed bonus is capped at +10 Reaction and +5D6 (Matrix p. 24).
  const cap = (bonus, dice) => ({ bonus: Math.min(10, bonus), dice: 1 + Math.min(5, dice) });
  const dni = cap((hot ? 2 : 0) + effectiveRI * 2, (hot ? 1 : 0) + effectiveRI);
  const manual = cap(effectiveRI * 2, effectiveRI);
  return {
    mpcp, ri, riCap, effectiveRI, hot, hackingPool,
    dniReaction: int(intelligence) + dni.bonus, dniDice: dni.dice,
    manualReaction: int(reaction) + manual.bonus, manualDice: manual.dice,
  };
}

// Program cost per Mp by rating (SR3 p. 304): 1-3 100¥, 4-6 200¥, 7-9 500¥, 10+ 1,000¥.
export const programCostPerMp = (rating) => {
  const r = int(rating);
  if (r <= 3) return 100;
  if (r <= 6) return 200;
  if (r <= 9) return 500;
  return 1000;
};
export const programSize = (rating, multiplier) => int(rating) * int(rating) * int(multiplier);
export const programCost = (program) => programSize(program?.Rating, program?.Multiplyer) * programCostPerMp(program?.Rating);

// No program may be rated above the deck's MPCP (SR3 p. 206; Matrix p. 20). At SR3 character
// creation no gear may be rated above 6 (SR3 p. 60).
export const maxProgramRating = (deck, { chargen = false } = {}) => {
  const mpcp = Math.max(1, int(deck?.Persona));
  return chargen ? Math.min(mpcp, 6) : mpcp;
};

/**
 * Problems with adding a deck at character creation (SR3 p. 60: no rating above 6,
 * no Availability above 8). A deck's rating is its MPCP. SR3 only; the availability check
 * follows the "Enforce Availability 8" switch, like the Gear tab.
 */
export function deckAddProblems(deck, { edition = 'SR3', chargen = false, enforceAvailability = true } = {}) {
  if (edition !== 'SR3' || !chargen || !deck) return [];
  const problems = [];
  if (int(deck.Persona) > 6) problems.push(`MPCP ${deck.Persona} is above 6, the highest rating allowed at character creation (SR3 p. 60).`);
  const avail = parseAvailability(deck.Availability);
  if (enforceAvailability && avail != null && avail > CHARGEN_MAX_AVAILABILITY) {
    problems.push(`Availability ${deck.Availability} is above ${CHARGEN_MAX_AVAILABILITY}, the limit at character creation (SR3 p. 60).`);
  }
  return problems;
}
