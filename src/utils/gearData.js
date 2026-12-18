// Gear catalog loading.
//
// SR3 gear lives in src/data/SR3/gear/: one JSON file per category, plus
// index.json, which lists the categories in their display order and names
// each one's file. Other editions still keep a single Gear.json.
//
// Everything is loaded on demand, so the gear data stays out of the app's
// first download. A tab asks only for what it needs: the Gear tab loads every
// category, Vehicles loads only the vehicle weapons. Results are cached per
// edition and category, so each file is fetched at most once.

import { useEffect, useState } from 'react';
import sr3Index from '../data/SR3/gear/index.json';

// Lazy importers: each value is () => import(file). index.json is small and
// imported eagerly above, so it is left out here.
const sr3Files = import.meta.glob(['../data/SR3/gear/*.json', '!../data/SR3/gear/index.json']);
const legacyFiles = import.meta.glob('../data/*/Gear.json');

const moduleData = (m) => (m && 'default' in m ? m.default : m);

/**
 * Builds a loader. The app uses the default one below; tests pass their own
 * importers, because Jest has no import.meta.glob.
 *
 * split:  { [edition]: { index: [{ category, file }], files: { [path]: () => Promise } , dir } }
 * legacy: { [path]: () => Promise }, keyed like '../data/SR2/Gear.json'
 */
export function createGearLoader({ split = {}, legacy = {} } = {}) {
  const categoryCache = {}; // `${edition}|${category}` -> Promise<categoryObject>
  const legacyCache = {};   // edition -> Promise<wholeGearObject>

  const loadLegacy = (edition) => {
    if (!legacyCache[edition]) {
      const importer = legacy[`../data/${edition}/Gear.json`];
      legacyCache[edition] = importer ? importer().then(moduleData) : Promise.resolve({});
    }
    return legacyCache[edition];
  };

  /** Category names for an edition, in display order (split editions only; others resolve after loading). */
  const categoriesOf = (edition) => split[edition]?.index.map((e) => e.category) ?? null;

  /**
   * Loads gear for an edition. With `categories`, loads only those (names that
   * don't exist are skipped). Resolves to { [category]: { Name, attributes, entries } },
   * keys in the edition's own order.
   */
  const loadGear = async (edition, categories) => {
    const cfg = split[edition];
    if (!cfg) {
      const all = await loadLegacy(edition);
      if (!categories) return all;
      return Object.fromEntries(Object.keys(all).filter((k) => categories.includes(k)).map((k) => [k, all[k]]));
    }
    const wanted = cfg.index.filter((e) => !categories || categories.includes(e.category));
    const loaded = await Promise.all(wanted.map((e) => {
      const key = `${edition}|${e.category}`;
      if (!categoryCache[key]) {
        const importer = cfg.files[`${cfg.dir}/${e.file}`];
        if (!importer) throw new Error(`Gear file missing for ${edition} "${e.category}": ${e.file}`);
        categoryCache[key] = importer().then(moduleData).catch((err) => {
          delete categoryCache[key]; // let a later visit retry after a network error
          throw err;
        });
      }
      return categoryCache[key];
    }));
    return Object.fromEntries(wanted.map((e, i) => [e.category, loaded[i]]));
  };

  return { loadGear, categoriesOf };
}

const defaultLoader = createGearLoader({
  split: { SR3: { index: sr3Index, files: sr3Files, dir: '../data/SR3/gear' } },
  legacy: legacyFiles,
});

export const loadGear = defaultLoader.loadGear;

/** Starts fetching an edition's gear in the background, so the Gear tab opens without a wait. */
export function preloadGear(edition) {
  loadGear(edition).catch(() => {}); // errors resurface when the tab actually loads
}

/**
 * React hook: { data, error }. `data` is null until loaded.
 * Pass the same `categories` array identity between renders (or a string key).
 */
export function useGearData(edition, categories, loader = loadGear) {
  const catKey = categories ? [].concat(categories).join('\u0000') : '';
  const [state, setState] = useState({ key: null, data: null, error: null });
  const key = `${edition}|${catKey}`;

  useEffect(() => {
    let live = true;
    loader(edition, catKey ? catKey.split('\u0000') : undefined)
      .then((data) => { if (live) setState({ key, data, error: null }); })
      .catch((error) => { if (live) setState({ key, data: null, error }); });
    return () => { live = false; };
  }, [edition, catKey, key, loader]);

  // Never hand back another edition's data while the new one loads.
  return state.key === key ? { data: state.data, error: state.error } : { data: null, error: null };
}
