// SR3 contact rules: SR3 pp. 61-62 and 253-256, Shadowrun Companion pp. 60-67, Matrix pp. 126-132.

export const FREE_CONTACTS = 2; // two free Level 1 contacts at creation (SR3 p. 61)

// What each level does in play (SR3 pp. 254-256) and what it costs (SR3 p. 62; SRComp p. 60).
export const CONTACT_LEVELS = {
  1: {
    label: 'Contact',
    cost: 5000,
    upkeep: 500,
    etiquetteDice: 0,
    perks: [
      'May keep what it knows to itself; it owes you no loyalty (SR3 p. 254).',
      'When asked about you, the GM may roll its Intelligence (6) to see if it even remembers you (SR3 p. 255).',
    ],
  },
  2: {
    label: 'Buddy',
    cost: 10000,
    upkeep: 3000,
    etiquetteDice: 1,
    perks: [
      '+1 die on Etiquette tests to get information from it (SR3 p. 255).',
      'Always gives you the information it has, and may keep an ear to the ground for you.',
      'Resists questions about you with an Opposed Willpower (5) test.',
    ],
  },
  3: {
    label: 'Friend For Life',
    cost: 200000,
    upkeep: 7000,
    etiquetteDice: 2,
    perks: [
      '+2 dice on Etiquette tests to get information from it (SR3 p. 255).',
      'Will drop everything to help you.',
      'Resists questions about you with an Opposed Willpower (6) test.',
    ],
  },
};

// Data havens and databases bought as Matrix contacts (Matrix pp. 128-129).
export const DATA_HAVENS = [
  { name: 'Shadowland', level: 2, fixedLevel: true, needsComputer: true, page: 'SRComp p. 65; Matrix p. 128' },
  { name: 'Nexus', level: 2, page: 'Matrix p. 128', note: 'The GM may count it as Level 3.' },
  { name: 'Other data haven / underground archive', level: 2, page: 'Matrix p. 128' },
];

export const DATABASES = [
  { name: 'Federal Election Commission', area: 'Federal Records', searchModifier: -1 },
  { name: 'Department of Motor Vehicles', area: 'State Records', searchModifier: 1 },
  { name: 'Department of Corrections', area: 'County Records', searchModifier: 3 },
  { name: 'Building Permits', area: 'City Records', searchModifier: 0 },
  { name: 'Intel-XS', area: 'Consumer Records', searchModifier: -1 },
  { name: 'NewsNet Morgue', area: 'Media Records', searchModifier: 2 },
  { name: 'Lone Star Criminal Archives', area: 'Security Records', searchModifier: 1, upkeepMultiplier: 2 },
  { name: 'Memory Well', area: 'Matrix Records', searchModifier: 2 },
  { name: "Dun & Bradstreet's Index", area: 'Business Records', searchModifier: 0 },
  { name: 'Nanonet Journal Archives', area: 'Scientific Records', searchModifier: -1 },
  { name: 'Business Thaumaturgy Datanet Archives', area: 'Magical Records', searchModifier: 1 },
];

export const CONTACT_KINDS = { person: 'Person', dataHaven: 'Data haven', database: 'Database' };

export const contactKind = (c) => (c?.Kind === 'dataHaven' || c?.Kind === 'database' ? c.Kind : 'person');
export const isEarned = (c) => c?.Type === 'earned';
const level = (c) => Math.min(3, Math.max(1, Number(c?.Level) || 1));

export function databasePreset(name) {
  return DATABASES.find((d) => d.name === name) || null;
}
export function dataHavenPreset(name) {
  return DATA_HAVENS.find((d) => d.name === name) || null;
}

const countEdge = (edges, id) => (edges || []).filter((e) => e?.id === id).length;

// Free Level 1 contacts: 2, +1 per Extra Contact, +1 for Friends Abroad (SRComp p. 27).
export function freeContactAllowance(edges = []) {
  return FREE_CONTACTS + countEdge(edges, 'extra-contact') + countEdge(edges, 'friends-abroad');
}

// Nuyen cost of each contact at creation. The free contacts are people (SR3 p. 61), so they
// cover Level 1 people in list order; data havens cost as their level, databases as Level 1
// (Matrix p. 128). Contacts earned in play cost nothing; contacts can't be bought after creation.
export function contactCosts(contacts = [], edges = []) {
  let free = freeContactAllowance(edges);
  return contacts.map((c) => {
    if (isEarned(c)) return { cost: 0, free: false };
    const kind = contactKind(c);
    const lvl = kind === 'database' ? 1 : level(c);
    if (kind === 'person' && lvl === 1 && free > 0) {
      free -= 1;
      return { cost: 0, free: true };
    }
    return { cost: CONTACT_LEVELS[lvl].cost, free: false };
  });
}

export function contactsTotalCost(contacts = [], edges = []) {
  return contactCosts(contacts, edges).reduce((sum, c) => sum + c.cost, 0);
}

// Yearly upkeep (SRComp p. 60). Data havens use their level; databases count as Level 1 (Matrix p. 128).
export function contactUpkeep(c) {
  const kind = contactKind(c);
  if (kind === 'database') {
    const preset = databasePreset(c.Name);
    return CONTACT_LEVELS[1].upkeep * (preset?.upkeepMultiplier || 1);
  }
  return CONTACT_LEVELS[level(c)].upkeep;
}

// Friends of a Friend (SRComp p. 62): one contact at each level, two for fixers and Mr. Johnsons.
export function friendsOfAFriend(c) {
  if (contactKind(c) !== 'person') return null;
  const arch = String(c?.Archtype || '').toLowerCase();
  const perLevel = /fixer|johnson|fence/.test(arch) ? 2 : 1;
  return { perLevel, total: perLevel * 3, isFixer: /fixer|fence/.test(arch) };
}

// Optional rule (SRComp p. 60): raise a person contact one level for 2 x the new level in Karma, GM approval.
export function karmaToRaise(c) {
  if (contactKind(c) !== 'person' || level(c) >= 3) return null;
  return 2 * (level(c) + 1);
}

// The lines shown on the Contacts tab and the Sheet for one contact.
export function contactPerks(c) {
  const kind = contactKind(c);
  if (kind === 'dataHaven') {
    const preset = dataHavenPreset(c.Name);
    const lines = [
      '-2 TN on Etiquette (Matrix) tests for searches through it (Matrix p. 128).',
      'Adds 2D6 to the Wrong Party Test; searches take 2D6 hours ÷ extra successes.',
      'Runs on barter: expect to trade data or favors and contribute paydata now and then.',
    ];
    if (preset?.fixedLevel) lines.push('Always a Level 2 contact; its level can\'t be raised (SRComp p. 65).');
    if (preset?.note) lines.push(preset.note);
    return lines;
  }
  if (kind === 'database') {
    const preset = databasePreset(c.Name);
    const lines = [
      'Search it with Computer (Search Operations), not Etiquette (Matrix p. 128).',
      'Specific area searches here are covered by the contact; no hourly fee (Matrix p. 130).',
    ];
    if (preset) {
      const m = preset.searchModifier;
      lines.unshift(`Search modifier ${m > 0 ? '+' : m < 0 ? '−' : '+'}${Math.abs(m)} TN (Matrix pp. 131-132).`);
      if (preset.upkeepMultiplier) lines.push('Restricted access: double the usual upkeep.');
    }
    return lines;
  }
  return CONTACT_LEVELS[level(c)].perks;
}

// One short line for the Sheet.
export function contactBonusSummary(c) {
  const kind = contactKind(c);
  if (kind === 'dataHaven') return '−2 TN Etiquette (Matrix) searches';
  if (kind === 'database') {
    const p = databasePreset(c.Name);
    return p ? `Computer (Search Ops) search, ${p.searchModifier >= 0 ? '+' : '−'}${Math.abs(p.searchModifier)} TN` : 'Computer (Search Ops) search';
  }
  const lvl = level(c);
  if (lvl === 1) return 'No bonus dice';
  return `+${CONTACT_LEVELS[lvl].etiquetteDice} Etiquette dice; Willpower (${lvl === 2 ? 5 : 6}) to protect you`;
}

// Warnings for the Contacts tab.
export function contactWarnings(contacts = [], { edges = [], flaws = [], skills = [] } = {}) {
  const out = [];
  if ((flaws || []).some((f) => f?.id === 'hung-out-to-dry') && contacts.length) {
    out.push('Hung Out to Dry: this character\'s contacts have all dried up, so it shouldn\'t have any (SRComp p. 27).');
  }
  const computer = (skills || []).find((s) => s?.name === 'Computer')?.rating ?? 0;
  if (contacts.some((c) => contactKind(c) === 'dataHaven' && c.Name === 'Shadowland') && computer < 1) {
    out.push('Shadowland needs Computer 1 or higher (SRComp p. 65).');
  }
  return out;
}
