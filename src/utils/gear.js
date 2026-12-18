// Gear rules: costs, ratings and character-creation limits (SR3 pp. 60, 272-273).
import { parseAvailability, CHARGEN_MAX_AVAILABILITY } from './cyberware';

export const CHARGEN_MAX_RATING = 6; // SR3 p. 60

const num = (s) => (/^\s*\d+(\.\d+)?\s*$/.test(String(s ?? '')) ? parseFloat(s) : null);

// What a gear entry's Cost text means.
//   fixed   - a plain price
//   formula - a price worked out from a rating ("Rating x 1000", "25000+(Rating×5000)")
//   addon   - "+50": added to the cost of the item it goes on (arrowheads, liners)
//   range   - "100-1000": the player picks a price in the range
//   manual  - anything else ("-", "NA", "varies", "Restricted", "As grenade x 10")
export const parseGearCost = (costText) => {
  const raw = String(costText ?? '').trim();
  const fixed = num(raw.replace(/,/g, ''));
  if (fixed !== null) return { kind: 'fixed', value: fixed, text: raw };

  const addon = raw.match(/^\+\s*(\d+(?:\.\d+)?)$/);
  if (addon) return { kind: 'addon', value: parseFloat(addon[1]), text: raw };

  const range = raw.replace(/,/g, '').match(/^(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)$/);
  if (range) return { kind: 'range', min: parseFloat(range[1]), max: parseFloat(range[2]), text: raw };

  // Rating formulas. The variable is a rating, Mp (megapulses) or a toxin's rating.
  const varMatch = raw.match(/rating|\bmp\b|\btoxin\b/i) || raw.match(/per point/i);
  if (varMatch) {
    const label = /mp/i.test(varMatch[0]) ? 'Mp' : /toxin/i.test(varMatch[0]) ? 'Toxin rating' : 'Rating';
    const expr = raw
      .replace(/,/g, '')
      .replace(/(\d)\s*per point/i, '$1*R')
      .replace(/rating|\bmp\b|\btoxin\b/gi, 'R')
      .replace(/R(?=\d)/g, 'R*')
      .replace(/[x×X]/g, '*')
      .replace(/\s+/g, '');
    if (/^[\d.R+*()]+$/.test(expr) && expr.includes('R')) {
      // eslint-disable-next-line no-new-func
      const fn = new Function('R', `return (${expr});`);
      return { kind: 'formula', label, fn, text: raw };
    }
  }
  return { kind: 'manual', text: raw };
};

// The rating an entry is sold at: its Rating field, or "[3]" / "Rating 3" / "Rating 2-3" in the name.
export const itemRating = (item) => {
  const r = num(item?.Rating);
  if (r !== null) return r;
  const name = String(item?.Name ?? '');
  const m = name.match(/\[(\d+)\]/) || name.match(/rating\s*(\d+)/i);
  return m ? parseInt(m[1], 10) : null;
};

// Price for one unit. Returns null when the player has to enter it.
export const gearUnitCost = (item, { rating = null, manualCost = null } = {}) => {
  const parsed = parseGearCost(item?.Cost ?? item?.['$Cost']);
  switch (parsed.kind) {
    case 'fixed':
    case 'addon':
      return parsed.value;
    case 'formula': {
      const r = parseFloat(rating);
      if (!Number.isFinite(r) || r < 0) return null;
      const v = parsed.fn(r);
      return Number.isFinite(v) ? Math.round(v * 100) / 100 : null;
    }
    case 'range': {
      const v = parseFloat(manualCost);
      return Number.isFinite(v) && v >= parsed.min && v <= parsed.max ? v : null;
    }
    default: {
      const v = parseFloat(manualCost);
      return Number.isFinite(v) && v >= 0 ? v : null;
    }
  }
};

// Safe number for totals: anything that isn't a number counts as 0 instead of turning the total into NaN.
export const costNumber = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};

export const gearLineCost = (gear) => costNumber(gear?.Cost) * costNumber(gear?.Amount ?? 1);

// Availability text like "+1/+12hrs" is relative to another item and can't be checked on its own.
const isRelativeAvailability = (a) => /^\s*[+x×-]/i.test(String(a ?? ''));

// Problems that stop an item being added. Empty list = OK.
export const gearAddProblems = (item, {
  chargen = false, enforceAvailability = true, rating = null, edition = 'SR3', unitCost = undefined,
} = {}) => {
  const problems = [];
  if (unitCost === null) {
    const p = parseGearCost(item?.Cost ?? item?.['$Cost']);
    if (p.kind === 'formula') problems.push(`Enter the ${p.label.toLowerCase()} to work out the cost (${p.text}).`);
    else if (p.kind === 'range') problems.push(`Enter a cost from ${p.min} to ${p.max}.`);
    else problems.push(`The book gives no fixed price ("${p.text || 'blank'}"); enter the cost your gamemaster agrees.`);
  }
  if (edition !== 'SR3' || !chargen) return problems;

  const r = rating !== null && rating !== undefined && rating !== '' ? parseFloat(rating) : itemRating(item);
  if (Number.isFinite(r) && r > CHARGEN_MAX_RATING) {
    problems.push(`Rating ${r} is over ${CHARGEN_MAX_RATING}, the limit for gear bought at character creation (SR3 p. 60).`);
  }
  if (enforceAvailability && !isRelativeAvailability(item?.Availability)) {
    const a = parseAvailability(item?.Availability);
    if (a !== null && a > CHARGEN_MAX_AVAILABILITY) {
      problems.push(`Availability ${a} is over ${CHARGEN_MAX_AVAILABILITY}, the limit for gear bought at character creation (SR3 p. 60).`);
    }
  }
  return problems;
};
