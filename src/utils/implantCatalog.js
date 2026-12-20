// Cyberware and bioware catalog: browse tree, rating groups, columns and search.
// Built on the Gear catalog's book filter and sorting (utils/gearCatalog.js).
import { isVisible, sortValue, bookCodeOf } from './gearCatalog';

export { isVisible, sortValue, bookCodeOf };

// ── Browse trees ───────────────────────────────────────────────────────
export const CYBER_GROUPS = [
  { name: 'Head', categories: ['HEADWEAR', 'EYES', 'EARS', 'SENSEWARE', 'COMMUNICATIONS', 'MATRIXWARE', 'RIGGER'] },
  { name: 'Body', categories: ['BODYWARE', 'CYBERWEAPONS', 'NANOWARE'] },
  { name: 'Limbs', categories: ['CYBERLIMBS', 'CYBERLIMB MODS', 'HANDS', 'FEET'] },
  { name: 'Other', categories: ['VARIOUS'] },
];

export const BIO_GROUPS = [
  { name: 'Bioware', categories: ['STANDARD', 'CULTURED', 'COSMETIC', 'NANOWARE'] },
  { name: 'Genetech', categories: ['GENETECH'] },
];

const LABELS = {
  HEADWEAR: 'Headware', EYES: 'Eyes', EARS: 'Ears', SENSEWARE: 'Senseware', COMMUNICATIONS: 'Communications',
  MATRIXWARE: 'Matrixware', RIGGER: 'Rigger', BODYWARE: 'Bodyware', CYBERWEAPONS: 'Cyberweapons',
  NANOWARE: 'Nanoware', CYBERLIMBS: 'Cyberlimbs', 'CYBERLIMB MODS': 'Cyberlimb modifications',
  HANDS: 'Hands', FEET: 'Feet', VARIOUS: 'Various', STANDARD: 'Basic bioware', CULTURED: 'Cultured bioware',
  COSMETIC: 'Cosmetic', GENETECH: 'Genetech',
};
export const implantCategoryLabel = (cat) => LABELS[cat] ?? cat;

// ── Rating groups ──────────────────────────────────────────────────────
// The rating can sit anywhere in the name: "Wired Reflexes [2]", "Cyberliver[3]T-MAXX",
// "Symbiotes[1](90%)", "Ruthenium Skin Implants [2]  1".
export const implantRating = (name) => {
  const m = String(name ?? '').match(/\[(\d+)\]/);
  return m ? parseInt(m[1], 10) : null;
};

// Name without the rating, for grouping and display.
export const implantBaseName = (name) => String(name ?? '')
  .replace(/\s*\[\d+\]\s*/, ' ')
  .replace(/\(\d+%\)/, '')
  .replace(/\s*\bMP\s+\S+\s*$/, '') // Skillwires [n] MP x: one row for every version
  .replace(/\s+\d+\s*$/, '')
  .replace(/\s+/g, ' ')
  .trim();

export const buildImplantRows = (entries, category) => {
  const rows = [];
  const byKey = new Map();
  entries.forEach((item) => {
    if (implantRating(item.Name) === null) {
      rows.push({ key: `${category}|${item.Name}|${item.BookPage}|${rows.length}`, category, items: [item] });
      return;
    }
    const base = implantBaseName(item.Name);
    const key = `${category}|${base}|${bookCodeOf(item)}`;
    if (!byKey.has(key)) {
      const row = { key, category, items: [], base };
      byKey.set(key, row);
      rows.push(row);
    }
    byKey.get(key).items.push(item);
  });
  rows.forEach((row) => row.items.sort((a, b) => (implantRating(a.Name) ?? 0) - (implantRating(b.Name) ?? 0)));
  return rows;
};

export const implantRowName = (row) => (row.items.length > 1 ? row.base : String(row.items[0].Name).replace(/\s+/g, ' ').trim());

// Picker labels: the rating, or the full name when two items share a rating.
export const ratingOptions = (row) => {
  if (row.items.length < 2) return [];
  const ratings = row.items.map((i) => implantRating(i.Name));
  const dup = new Set(ratings).size !== ratings.length;
  return row.items.map((item, i) => (dup ? String(item.Name).replace(/\s+/g, ' ').trim() : String(ratings[i])));
};

// ── Columns ────────────────────────────────────────────────────────────
export const CYBER_COLUMNS = [
  { key: 'EssCost', label: 'Essence' },
  { key: 'Availability', label: 'Avail' },
  { key: 'StreetIndex', label: 'Street' },
  { key: 'Cost', label: 'Cost' },
];
export const BIO_COLUMNS = [
  { key: 'BioIndex', label: 'Bio Index' },
  { key: 'Availability', label: 'Avail' },
  { key: 'StreetIndex', label: 'Street' },
  { key: 'Cost', label: 'Cost' },
];

// Cell text; a rated row shows its range.
export const implantCell = (row, key) => {
  const first = row.items[0];
  if (row.items.length > 1 && ['EssCost', 'BioIndex', 'Cost'].includes(key)) {
    const last = row.items[row.items.length - 1];
    return first[key] === last[key] ? first[key] : `${first[key]}–${last[key]}`;
  }
  return first[key] ?? '';
};

// ── Search ─────────────────────────────────────────────────────────────
export const implantMatches = (row, query) => {
  const q = String(query ?? '').trim().toLowerCase();
  if (!q) return true;
  const first = row.items[0];
  const hay = `${implantRowName(row)} ${first.Name} ${implantCategoryLabel(row.category)} ${first.Notes ?? ''} ${first.Mods ?? ''}`.toLowerCase();
  return q.split(/\s+/).every((w) => hay.includes(w));
};
