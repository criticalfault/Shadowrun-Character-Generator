// Drug use, crash, addiction and tolerance tracking (Man & Machine pp. 104-110).
import { DRUG_EFFECTS, DRUG_ALIASES } from '../data/SR3/DrugEffects';

export const drugKey = (name) => {
  const n = String(name ?? '').replace(/\s*\(.*\)\s*$/, '').trim();
  const aliased = DRUG_ALIASES[n] ?? n;
  return DRUG_EFFECTS[aliased] ? aliased : null;
};
export const drugDef = (name) => DRUG_EFFECTS[drugKey(name)] ?? null;

const blank = () => ({
  doses: 0,            // applications taken in total
  addMod: 0,           // Addiction Rating increase so far (resets when addiction sets in)
  tolMod: 0,           // Tolerance Rating increase so far
  dosesSinceAddicted: 0,
  addicted: {},        // { M: true, P: true }
  tolerant: false,
  status: 'clean',     // 'clean' | 'high' | 'crashing'
});

export const drugRecord = (state, key) => ({ ...blank(), ...(state?.[key] ?? {}) });

// Current ratings for this character. Once addicted, the Addiction Rating reverts to base + 1 (p. 104).
export const currentAddiction = (def, rec, type) => {
  const base = def.addiction[type];
  if (base === undefined) return null;
  return (rec.addicted[type] ? base + 1 : base) + rec.addMod;
};
export const currentTolerance = (def, rec) => def.tolerance + rec.tolMod;

const typeLabel = { M: 'mental', P: 'physical' };
const testAttr = { M: 'unaugmented Willpower', P: 'unaugmented Body' };

// Take one dose. Returns { state, messages }.
export const takeDose = (state, name, { isDwarf = false } = {}) => {
  const key = drugKey(name);
  const def = DRUG_EFFECTS[key];
  if (!def) return { state, messages: [] };
  const rec = drugRecord(state, key);
  const messages = [];
  const first = rec.doses === 0;
  const wasHigh = rec.status === 'high';
  rec.doses += 1;
  if (Object.keys(rec.addicted).length) rec.dosesSinceAddicted += 1;

  // Edge: every (pre- or post-addiction Edge) doses, Addiction and Tolerance each rise by 1 (p. 104)
  const addictedNow = Object.keys(rec.addicted).length > 0;
  const edgeN = addictedNow ? def.edge[1] : def.edge[0];
  const count = addictedNow ? rec.dosesSinceAddicted : rec.doses;
  let rose = false;
  if (edgeN && count % edgeN === 0) {
    rec.addMod += 1;
    rec.tolMod += 1;
    rose = true;
  }

  if (wasHigh) {
    messages.push('Already high: an extra dose doesn\'t add to the effects (M&M p. 106). Overdose guideline: an extra box of damage every (Body) doses (p. 107).');
  } else {
    rec.status = 'high';
    messages.push(`Effects: ${def.effectNotes} Duration: ${def.duration}. Speed: ${def.speed}.`);
    if (def.damage) messages.push(`Resist ${def.damage} with Body once the Speed has passed (M&M p. 106).`);
  }

  // Addiction tests: first use, and each time the Addiction Rating rises while not yet addicted
  ['M', 'P'].forEach((t) => {
    if (def.addiction[t] === undefined || rec.addicted[t]) return;
    if (first || rose) {
      const tn = currentAddiction(def, rec, t);
      const dwarf = t === 'P' && isDwarf ? ' (dwarves get +2 dice)' : '';
      messages.push(`Addiction test (${typeLabel[t]}): roll ${testAttr[t]}${dwarf} against TN ${tn}. One success avoids addiction; if it fails, tick "Addicted (${t})".`);
    }
  });
  if (rose) {
    messages.push(`Dose ${rec.doses} reached the drug's Edge (${edgeN}): Addiction and Tolerance Ratings each rise by 1.`);
  }
  if (def.everyNDoses && rec.doses % def.everyNDoses.n === 0) messages.push(def.everyNDoses.note);
  if (rec.tolerant) messages.push('Tolerant: the drug no longer satisfies the craving; at the gamemaster\'s discretion it has half its normal effect (p. 109).');

  // Tolerance tests are made after the effects wear off; remember that one is owed
  if (first || rose) rec.toleranceTestDue = true;

  return { state: { ...(state ?? {}), [key]: rec }, messages };
};

// The high wears off. Returns { state, messages } with the crash and any tests owed.
export const finishDose = (state, name) => {
  const key = drugKey(name);
  const def = DRUG_EFFECTS[key];
  if (!def) return { state, messages: [] };
  const rec = drugRecord(state, key);
  const messages = [];
  const hasCrash = def.crashNotes || (def.crash ?? []).length;
  rec.status = hasCrash ? 'crashing' : 'clean';
  if (def.crashNotes) messages.push(`Crash: ${def.crashNotes}${def.crashDuration ? ` Duration: ${def.crashDuration}.` : ''}`);
  else messages.push('The effects wear off. No crash.');
  if (rec.toleranceTestDue && !rec.tolerant) {
    messages.push(`Tolerance test: roll Body against TN ${currentTolerance(def, rec)}. No successes means you've become tolerant; tick "Tolerant" (M&M p. 109).`);
    rec.toleranceTestDue = false;
  }
  if (Object.keys(rec.addicted).length) {
    messages.push(`Addicted: next fix within ${def.fix} (one extension with a successful test against the current Addiction Rating), and an Addiction Rating test once a month or lose a point of Body (M&M p. 109).`);
  }
  return { state: { ...(state ?? {}), [key]: rec }, messages };
};

export const endCrash = (state, name) => {
  const key = drugKey(name);
  if (!key) return state;
  return { ...(state ?? {}), [key]: { ...drugRecord(state, key), status: 'clean' } };
};

// Mark addiction for one type. Once addicted the Addiction Rating reverts to base + 1 and post-addiction Edge counting starts.
export const setAddicted = (state, name, type, value) => {
  const key = drugKey(name);
  if (!key) return state;
  const rec = drugRecord(state, key);
  const addicted = { ...rec.addicted };
  if (value) addicted[type] = true; else delete addicted[type];
  const becameAddicted = value && !Object.keys(rec.addicted).length;
  return {
    ...(state ?? {}),
    [key]: { ...rec, addicted, ...(becameAddicted ? { addMod: 0, dosesSinceAddicted: 0 } : {}) },
  };
};

export const setTolerant = (state, name, value) => {
  const key = drugKey(name);
  if (!key) return state;
  return { ...(state ?? {}), [key]: { ...drugRecord(state, key), tolerant: Boolean(value) } };
};

// Attribute changes from every drug that is high or crashing.
// `totals` gives each attribute's value before drugs, needed for "set to" and "halve" effects.
export const drugBonuses = (state, totals = {}) => {
  const bonuses = {};
  let initiativeDice = 0;
  let painResistance = 0;
  const active = [];
  Object.entries(state ?? {}).forEach(([key, rec]) => {
    const def = DRUG_EFFECTS[key];
    if (!def || !rec || (rec.status !== 'high' && rec.status !== 'crashing')) return;
    const ops = rec.status === 'high' ? def.effects : def.crash;
    (ops ?? []).forEach((op) => {
      const cur = (totals[op.attr] ?? 0) + (bonuses[op.attr] ?? 0);
      let delta = 0;
      if (op.add !== undefined) delta = op.add;
      else if (op.setTo !== undefined) delta = op.setTo - cur;
      else if (op.half) delta = Math.floor(cur / 2) - cur;
      bonuses[op.attr] = (bonuses[op.attr] ?? 0) + delta;
    });
    if (rec.status === 'high') {
      initiativeDice += def.initiativeDice ?? 0;
      painResistance = Math.max(painResistance, def.painResistance ?? 0);
    }
    active.push({ key, status: rec.status });
  });
  return { bonuses, initiativeDice, painResistance, active };
};
