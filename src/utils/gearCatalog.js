// Gear catalog: the browse tree, table columns, rating groups and book filtering for the Gear tab.
import AllBooks from '../data/Books.json';
import { itemRating } from './gear';

// ── Browse tree ─────────────────────────────────────────────────────────
// Each data category sits under one group. Categories not listed fall under "Other".
export const GEAR_GROUPS = [
  { name: 'Weapons', categories: ['Melee weapons', 'Bow and crossbow', 'Firearms', 'Miscellaneous Weapons', 'Rockets and Missiles', 'Grenades', 'Explosives'] },
  { name: 'Ammo and accessories', categories: ['Ammunition', 'Firearms Accessories', 'FireForce Storage Frames', 'FireForce Attachments'] },
  { name: 'Armor and clothing', categories: ['Clothing and Armor'] },
  { name: 'Electronics', categories: ['Stuff With Ratings', 'Surveillance and Security', 'S+S Vision Enhancers', 'Pocket Secretaries', 'Credstick', 'Chips', 'Simsense', 'OCC Encoders', 'Miscellaneous Components'] },
  { name: 'Magic', categories: ['Magical Equipment', 'Ritual Sorcery Materials'] },
  { name: 'Biotech and drugs', categories: ['Biotech', 'Drugs', 'Chemicals', 'Toxins', 'Nanoware Ratings'] },
  { name: 'Rigging', categories: ['Rigger Gear', 'Vehicle Gear', 'Vehicle Weapons'] },
  { name: 'Lifestyle', categories: ['Lifestyles', 'Lifestyle Extras'] },
  { name: 'Other', categories: ['SOTA Gear'] },
];

// Friendlier labels for data category names.
const CATEGORY_LABELS = {
  'Stuff With Ratings': 'Rated electronics and tools',
  'S+S Vision Enhancers': 'Vision enhancers',
  'Nanoware Ratings': 'Nanoware',
  'Melee weapons': 'Melee weapons',
  'Bow and crossbow': 'Bows and crossbows',
  'Clothing and Armor': 'Clothing and armor',
  'Firearms Accessories': 'Firearm accessories',
  'Miscellaneous Weapons': 'Other weapons',
  'Miscellaneous Components': 'Electronics components',
  'SOTA Gear': 'State of the Art gear',
  'Rockets and Missiles': 'Rockets and missiles',
  'Surveillance and Security': 'Surveillance and security',
  'Lifestyle Extras': 'Lifestyle extras',
  'Magical Equipment': 'Magical equipment',
  'Ritual Sorcery Materials': 'Ritual sorcery materials',
  'Vehicle Gear': 'Vehicle gear',
  'Vehicle Weapons': 'Vehicle weapons',
  'Rigger Gear': 'Rigger gear',
  'Pocket Secretaries': 'Pocket secretaries',
  'Credstick': 'Credsticks',
  'OCC Encoders': 'OCC encoders',
};
export const categoryLabel = (cat) => CATEGORY_LABELS[cat] ?? cat;

// Firearm classes, from the tag at the end of the name ("Ares Predator (HPist)").
const FIREARM_CLASSES = [
  ['Hold-out pistols', ['HOPist', 'LHOP', 'LHop']],
  ['Light pistols', ['LPist']],
  ['Machine pistols', ['MaPist']],
  ['Heavy pistols', ['HPist', 'VHP', 'GJPist']],
  ['Tasers', ['Tasr']],
  ['Submachine guns', ['SMG']],
  ['Carbines and sport rifles', ['Carb', 'carb', 'LCarb', 'Lcarb', 'SptR']],
  ['Assault rifles', ['AsRf']],
  ['Sniper rifles', ['Snip', 'HSnip', 'HSR', 'AmRf']],
  ['Shotguns', ['ShtG']],
  ['Machine guns', ['LMG', 'MMG', 'HMG', 'MinG']],
  ['Launchers and heavy weapons', ['GrLn', 'MisLn', 'ACan', 'MrTr', 'GATGM', 'Flthr', 'cig']],
  ['Cyber weapons', ['CYB']],
];
const FIREARM_CLASS_BY_TAG = Object.fromEntries(FIREARM_CLASSES.flatMap(([label, tags]) => tags.map((t) => [t, label])));
export const FIREARM_CLASS_ORDER = [...FIREARM_CLASSES.map(([l]) => l), 'Other firearms'];

const nameTag = (name) => {
  const m = String(name ?? '').trim().match(/\(([A-Za-z]+)\)\s*$/);
  return m ? m[1] : null;
};
export const firearmClass = (item) => FIREARM_CLASS_BY_TAG[nameTag(item?.Name)] ?? 'Other firearms';

// Rated electronics and tools ("Stuff With Ratings"), grouped the way the SR3 gear
// tables head them (pp. 290-295) plus CC armor modifications. First match wins.
const RATED_CLASSES = [
  ['Armor modifications', /^(Chemical Seal|Fire Resistance|Gel Packs|Insulation|Nonconductive|Thermal Dampening)\b/i],
  ['Survival and medical', /air filter|chemsuit|chemical analyzer|survival bubble|nanoscanner|medkit|savior/i],
  ['Surveillance countermeasures', /bug scanner|line tap detector|data encryption system|dataline scanner|jammer|voice mask|white noise|headjammer/i],
  ['Security devices and B&E tools', /id scanner|maglock|chem sniffer|cyberware scanner|gas detection|magnetic anomaly|keypad sequencer|glasscutter|badgemaker|ultrasound emitter|autopicker|cellular glove|print coater|credstick verification|print duplication|smart corrosive/i],
  ['Surveillance', /recorder|codebreaker|dataline (xmt )?tap|microphone|signal locator|tracking signal|voice identifier|seismic|tripwire|motion sensor|heat sensor|sonar/i],
  ['Communications', /encrypt|decrypt|simlink|transceiver|satellite link|vidlink|master unit|comm unit|eccm|scanner|signal amp|repeater|receiver|tracker/i],
];
export const RATED_CLASS_ORDER = [...RATED_CLASSES.map(([l]) => l), 'Other rated gear'];
export const ratedClass = (item) => (RATED_CLASSES.find(([, re]) => re.test(String(item?.Name ?? ''))) ?? ['Other rated gear'])[0];

// Categories whose rows are split into sub-groups in the browse tree.
export const SUBCLASSES = {
  Firearms: { order: FIREARM_CLASS_ORDER, of: firearmClass },
  'Stuff With Ratings': { order: RATED_CLASS_ORDER, of: ratedClass },
};
export const subclassOf = (category, item) => SUBCLASSES[category]?.of(item) ?? null;

// Name for display: drops the old skill/class tag ("(EDG)", "(HPist)") and extra spaces.
// Ammunition tags such as "(Flechette)" or "(APDS)" are kept because they say which ammo it is.
const SKILL_TAGS = new Set(['MPist', 'EDG', 'CLB', 'POL', 'WHP', 'UNA', 'Chainsaw', ...Object.keys(FIREARM_CLASS_BY_TAG), 'Bow', 'SH', 'LCB', 'MCB', 'HCB', 'CB', 'TK', 'SL', 'Ctrp', 'Net', 'NtGn', 'BlsTa', 'VJMP', 'BG']);
export const displayName = (item) => {
  let n = String(item?.Name ?? '').replace(/\s+/g, ' ').trim();
  const tag = nameTag(n);
  if (tag && SKILL_TAGS.has(tag)) n = n.replace(/\s*\([A-Za-z]+\)\s*$/, '');
  return n;
};

// ── Books ──────────────────────────────────────────────────────────────
export const bookCodeOf = (item) => String(item?.BookPage ?? '').split('.')[0].trim();

// Shown only when its book belongs to this edition and is turned on (Dean, 2026-12-18).
// An item with no book code is shown, so nothing silently disappears; the audit gives each one a book.
export const isVisible = (item, { edition = 'SR3', booksFilter = [], vr2Active = false, category } = {}) => {
  const code = bookCodeOf(item);
  if (!code) return true;
  const book = AllBooks[code];
  if (book?.edition && book.edition !== 'both' && book.edition !== edition) return false;
  if (vr2Active && code === 'sr2' && ['Cyberdecks', 'Cyberdeck Other'].includes(category)) return false;
  return (booksFilter ?? []).includes(code);
};

// ── Rating groups ──────────────────────────────────────────────────────
// "Zetatech Radar Detector [1]" … "[10]" become one row with a rating picker.
export const ratingBaseName = (name) => String(name ?? '').replace(/\s*\[\d+\]\s*$/, '').trim();

export const buildRows = (entries, category) => {
  const rows = [];
  const byKey = new Map();
  entries.forEach((item) => {
    const isRated = /\[\d+\]\s*$/.test(String(item.Name ?? ''));
    if (!isRated) {
      rows.push({ key: `${category}|${item.Name}|${item.BookPage}|${rows.length}`, category, items: [item] });
      return;
    }
    const key = `${category}|${ratingBaseName(item.Name)}|${bookCodeOf(item)}`;
    if (!byKey.has(key)) {
      const row = { key, category, items: [] };
      byKey.set(key, row);
      rows.push(row);
    }
    byKey.get(key).items.push(item);
  });
  rows.forEach((row) => row.items.sort((a, b) => (itemRating(a) ?? 0) - (itemRating(b) ?? 0)));
  return rows;
};

export const rowName = (row) => (row.items.length > 1
  ? displayName({ Name: ratingBaseName(row.items[0].Name) })
  : displayName(row.items[0]));

export const rowRatings = (row) => (row.items.length > 1 ? row.items.map((i) => itemRating(i)) : []);

// ── Table columns ──────────────────────────────────────────────────────
const SKIP_COLUMNS = new Set(['', 'Name', 'Notes', 'Legal', 'BookPage', 'Book.Page', 'Street Index', 'Weight', 'Accessories']);
const COLUMN_LABELS = { Concealability: 'Conc', Availability: 'Avail', Ammunition: 'Ammo', 'Str.Min.': 'Str min', 'Mag:': 'Mag', KarmaCost: 'Karma' };
export const columnLabel = (c) => COLUMN_LABELS[c] ?? c;

export const columnsFor = (categoryData) => {
  const cols = (categoryData?.attributes ?? []).filter((c) => !SKIP_COLUMNS.has(c));
  // Cost last, then the book
  const ordered = cols.filter((c) => c !== 'Cost');
  return [...ordered, 'Cost'];
};
// Columns for search results that mix categories.
export const MIXED_COLUMNS = ['Category', 'Availability', 'Cost'];

// Sort key for a cell: numbers sort as numbers ("12/14 days" sorts by 12).
export const sortValue = (v) => {
  const s = String(v ?? '').trim();
  const m = s.match(/^-?\d+(\.\d+)?/);
  // "+Chemseal" (an add-on) sorts with C, not ahead of everything
  return m ? parseFloat(m[0]) : s.replace(/^[^a-z0-9]+/i, '').toLowerCase();
};

// ── Search ─────────────────────────────────────────────────────────────
export const matchesSearch = (row, query) => {
  const q = String(query ?? '').trim().toLowerCase();
  if (!q) return true;
  const words = q.split(/\s+/);
  const hay = `${rowName(row)} ${row.items[0].Name} ${categoryLabel(row.category)} ${row.items[0].Notes ?? ''}`.toLowerCase();
  return words.every((w) => hay.includes(w));
};
