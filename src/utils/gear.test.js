import { parseGearCost, gearUnitCost, itemRating, gearAddProblems, costNumber, gearLineCost } from './gear';

// SR3 gear is split into one file per category (src/data/SR3/gear/); reassemble it here.
const loadSR3Gear = () => Object.fromEntries(
  require('../data/SR3/gear/index.json').map((e) => [e.category, require(`../data/SR3/gear/${e.file}`)])
);

describe('parseGearCost', () => {
  test('plain, add-on and range prices', () => {
    expect(parseGearCost('1500')).toMatchObject({ kind: 'fixed', value: 1500 });
    expect(parseGearCost('+50')).toMatchObject({ kind: 'addon', value: 50 });
    expect(parseGearCost('100-1000')).toMatchObject({ kind: 'range', min: 100, max: 1000 });
  });
  test('rating formulas from the data', () => {
    const at = (text, r) => parseGearCost(text).fn(r);
    expect(at('Rating x 1000', 3)).toBe(3000);
    expect(at('200 x Rating', 2)).toBe(400);
    expect(at('RatingX1000', 4)).toBe(4000);
    expect(at('Rating×300', 2)).toBe(600);
    expect(at('25000+(Rating×5000)', 2)).toBe(35000);
    expect(at('50+(5×Mp)', 100)).toBe(550);
    expect(at('500 per point', 3)).toBe(1500);
    expect(at('500 x Toxin', 6)).toBe(3000);
    expect(parseGearCost('50+(5×Mp)').label).toBe('Mp');
  });
  test('no price', () => {
    ['-', 'NA', 'varies', 'Restricted', '(As arrow)', 'As grenade x 10', 'x5', ''].forEach((t) =>
      expect(parseGearCost(t).kind).toBe('manual'));
  });
});

describe('gearUnitCost', () => {
  test('formula needs a rating; range and manual need a typed price', () => {
    expect(gearUnitCost({ Cost: 'Rating×2000' })).toBeNull();
    expect(gearUnitCost({ Cost: 'Rating×2000' }, { rating: 3 })).toBe(6000);
    expect(gearUnitCost({ Cost: '100-1000' }, { manualCost: 50 })).toBeNull();
    expect(gearUnitCost({ Cost: '100-1000' }, { manualCost: 500 })).toBe(500);
    expect(gearUnitCost({ Cost: '-' }, { manualCost: 250 })).toBe(250);
    expect(gearUnitCost({ $Cost: '12000' })).toBe(12000);
  });
});

test('totals never become NaN', () => {
  expect(costNumber('-')).toBe(0);
  expect(gearLineCost({ Cost: 'NA', Amount: 2 })).toBe(0);
  expect(gearLineCost({ Cost: '300', Amount: '3' })).toBe(900);
});

describe('character creation limits (SR3 p. 60)', () => {
  test('rating over 6', () => {
    expect(itemRating({ Name: 'Zetatech Radar Detector [7]' })).toBe(7);
    expect(itemRating({ Name: 'SIN CredStick Checker Rating 2-3' })).toBe(2);
    expect(gearAddProblems({ Name: 'Zetatech Radar Detector [7]', Availability: '4/48hrs', Cost: '100' }, { chargen: true }).join(' ')).toMatch(/Rating 7/);
    expect(gearAddProblems({ Name: 'X', Cost: 'Rating x 100', Availability: '3/24hrs' }, { chargen: true, rating: 8, unitCost: 800 }).join(' ')).toMatch(/Rating 8/);
  });
  test('availability over 8, with the switch', () => {
    const item = { Name: 'Assault Cannon', Availability: '16/14 days', Cost: '6500' };
    expect(gearAddProblems(item, { chargen: true }).join(' ')).toMatch(/Availability 16/);
    expect(gearAddProblems(item, { chargen: true, enforceAvailability: false })).toEqual([]);
    expect(gearAddProblems(item, { chargen: false })).toEqual([]);
    expect(gearAddProblems({ Name: 'Seal', Availability: '+1/+12hrs', Cost: '250' }, { chargen: true })).toEqual([]);
  });
  test('SR2 skips SR3 creation limits', () => {
    expect(gearAddProblems({ Name: 'A [9]', Availability: '20/1 mo', Cost: '1' }, { chargen: true, edition: 'SR2' })).toEqual([]);
  });
  test('missing price blocks the add', () => {
    expect(gearAddProblems({ Name: 'Witch', Cost: '-' }, { unitCost: null }).join(' ')).toMatch(/no fixed price/);
  });
});

describe('SR3 gear data checks (gear audit 2026-12-18)', () => {
  const data = loadSR3Gear();
  const books = require('../data/Books.json');
  const all = Object.entries(data).flatMap(([cat, v]) => v.entries.map((e) => ({ ...e, _cat: cat })));
  const find = (cat, name) => data[cat].entries.find((e) => e.Name === name && /^(sr3|cc)\./.test(e.BookPage));

  test('every book code is in Books.json (sta2 was renamed sota2)', () => {
    const unknown = all.map((e) => String(e.BookPage ?? '').split('.')[0]).filter((c) => c && !books[c]);
    expect([...new Set(unknown)]).toEqual([]);
  });
  test('the broken Vehicles category is gone (vehicles live on the Vehicles tab)', () => {
    expect(data.Vehicles).toBeUndefined();
  });
  test('camo suit and jacket follow the SR3 errata (p. 284: the printed rows were swapped)', () => {
    expect(find('Clothing and Armor', 'Camo Full Suit (Urban)')).toMatchObject({ Ballistic: '5', Impact: '3', Cost: '1200' });
    expect(find('Clothing and Armor', 'Camo Jacket (Urban)')).toMatchObject({ Ballistic: '3', Impact: '1', Cost: '800' });
  });
  test('knowsofts cost Mp x 150 and optical chips Mp x .5 (SR3 p. 294)', () => {
    data.Chips.entries.filter((e) => /^knowsoft/i.test(e.Name) && /^sr3/.test(e.BookPage))
      .forEach((e) => expect(Number(e.Cost)).toBe(Number(e.Memory) * 150));
    expect(find('Chips', 'Optical Memory Chip 100MP').Cost).toBe('50');
  });
  test('spot fixes', () => {
    expect(find('Melee weapons', 'Sap(CLB)').Damage).toBe('(STR+2)M Stun');
    expect(find('Melee weapons', 'Monofilament Whip(WHP)').Reach).toBe('2');
    expect(find('Ammunition', 'Spare Clip').Availability).toBe('2/24hrs');
    expect(find('Rockets and Missiles', 'MP Jabberwocky Rocket').Cost).toBe('6000');
    expect(find('Rockets and Missiles', 'MP Jabberwocky Missile').Cost).toBe('7000');
  });
});

test('two versions of one gun are labeled apart (Dean, 2026-12-18)', () => {
  const fa = loadSR3Gear().Firearms.entries;
  const named = (n) => fa.filter((e) => e.Name.replace(/\s+/g, ' ').trim() === n);
  expect(named('Mossberg CMDT (ShtG)')).toHaveLength(1);
  expect(named('Mossberg CMDT Sawed-Off (ShtG)')[0]).toMatchObject({ Concealability: '4', Damage: '8S' });
  expect(named('Mossberg SM-CMDT Sawed-Off (ShtG)')[0]).toMatchObject({ Concealability: '4', Damage: '8S' });
  expect(named('Ruger Thunderbolt, Laser Sight (HPist)')[0].Cost).toBe('1250');
  expect(named('Ruger Thunderbolt, Smartgun (HPist)')[0].Cost).toBe('1400');
});

describe('gear audit pass 2 data checks', () => {
  const data = loadSR3Gear();
  const all = (cat) => data[cat].entries;
  test('one Smartlink-2 smart goggles at 3,500¥ and one M&M splash grenade at 50¥ (M&M pp. 32, 117)', () => {
    expect(all('Firearms Accessories').filter((e) => e.Name === 'Smart Goggles, Smartlink-2').map((e) => e.Cost)).toEqual(['3500']);
    expect(all('Grenades').filter((e) => e.Name === 'Splash Grenade').map((e) => e.Cost)).toEqual(['50']);
  });
  test('ultrasound emitter/detector has ratings (SR3 p. 292: Rating x 400¥)', () => {
    const u = all('Stuff With Ratings').filter((e) => e.Name.startsWith('Ultrasound Emitter/Detector'));
    expect(u).toHaveLength(5);
    u.forEach((e) => expect(Number(e.Cost)).toBe(400 * Number(e.Rating)));
  });
  test('magnetic anomaly detector doorway is 5,000¥ x Rating (SR3 p. 292)', () => {
    all('Stuff With Ratings').filter((e) => e.Name.startsWith('Magnetic Anomaly Detector - Doorway'))
      .forEach((e) => expect(Number(e.Cost)).toBe(5000 * Number(e.Name.match(/\[(\d+)\]/)[1])));
  });
  test('M&M availability fixes', () => {
    const get = (cat, n) => all(cat).find((e) => e.Name === n && e.BookPage.startsWith('mm.'));
    expect(get('Drugs', 'Bliss').Availability).toBe('5/48hrs');
    expect(get('Firearms', 'Spray Tank').Availability).toBe('3/12hrs');
    expect(get('Chemicals', 'ACTH').Availability).toBe('5/12hrs');
  });
  test('Hi-C plastic rounds cite the Cannon Companion', () => {
    all('Ammunition').filter((e) => e.Name.includes('(Hi-C')).forEach((e) => expect(e.BookPage).toBe('cc.38'));
  });
});

test('errata and rulings applied (2026-12-18)', () => {
  const g = loadSR3Gear();
  const b = require('../data/SR3/Bioware.json');
  expect(g['Melee weapons'].entries.find((e) => e.Name === 'Shock Glove(UNA)').Damage).toBe('(STR-1)M Stun + 7S Stun');
  expect(g['Bow and crossbow'].entries.find((e) => e.Name.startsWith('Heavy Crossbow') && e.BookPage === 'sr3.276').Damage).toBe('6S');
  expect(g.Toxins.entries.find((e) => e.Name === 'Neuro-stun VIII')).toMatchObject({ Cost: '20', Availability: '4/24hrs' });
  Object.values(b).flat().filter((e) => e.Name.startsWith('Pathogenic Def.') && e.BookPage.startsWith('mm'))
    .forEach((e) => expect(e.Cost).toBe('24000'));
});

describe('gear audit pass 3 data checks', () => {
  const data = loadSR3Gear();
  const all = (cat) => data[cat].entries;
  const one = (cat, name) => {
    const m = all(cat).filter((e) => e.Name === name);
    expect(m).toHaveLength(1);
    return m[0];
  };
  test('CC p. 46 Armanté: Merlin and Professional rows are not swapped', () => {
    expect(one('Clothing and Armor', 'Armante "London Fog" Merlin')).toMatchObject({ Concealability: '12', Cost: '1500' });
    expect(one('Clothing and Armor', 'Armante "London Fog" Professional')).toMatchObject({ Concealability: '13', Cost: '1000' });
  });
  test('CC p. 49 Sleeping Tiger line has four pieces and the Grand Dame gown', () => {
    expect(all('Clothing and Armor').filter((e) => e.Name.includes('Sleeping Tiger')).map((e) => e.Cost)).toEqual(['300', '1000', '400', '500']);
    expect(one('Clothing and Armor', 'V-Island "Grand Dame" Gown').Cost).toBe('7500');
  });
  test('helmet options are listed once per armor type (SR3 p. 284, CC p. 51)', () => {
    const tracking = (label) => all('Clothing and Armor').filter((e) => e.Name.startsWith(`+Tracking Signal (${label})`));
    expect(tracking('security armor')).toHaveLength(10);
    expect(tracking('military armor')).toHaveLength(10);
    expect(one('Clothing and Armor', '+Helmet or Wrist Transceiver (security armor)').Cost).toBe('2500');
    expect(all('Clothing and Armor').some((e) => e.Name === '+Low-light (security armor)')).toBe(false);
  });
  test('minigrenades follow SR3 p. 283: +2 availability, same time, double cost', () => {
    expect(one('Grenades', 'Offensive HE Minigrenade')).toMatchObject({ Availability: '6/4days', Cost: '60' });
    expect(one('Grenades', 'Concussion Minigrenade').Damage).toBe('12M Stun');
    expect(one('Grenades', 'Gas Grenade')).toMatchObject({ Damage: 'Neuro-Stun VII', Weight: '.25' });
  });
  test('fetishes are flat-priced reusable items; ritual materials scale with Force (SR3 p. 305, MitS p. 170)', () => {
    expect(one('Magical Equipment', 'Fetish, Combat').Cost).toBe('200');
    expect(one('Ritual Sorcery Materials', 'Ritual Sorcery Materials, Combat [3]').Cost).toBe('3000');
  });
  test('accessories: no nameless imaging scopes or Gas Vent I (SR3 p. 282)', () => {
    expect(all('Firearms Accessories').filter((e) => e.Name === 'Imaging Scope')).toHaveLength(0);
    expect(all('Firearms Accessories').some((e) => e.Name === 'Gas Vent I')).toBe(false);
    expect(one('Firearms Accessories', 'Imaging Scope, Thermographic').Cost).toBe('1500');
  });
  test('components cite Matrix p. 169 and the power cord costs 150¥', () => {
    expect(all('Miscellaneous Components').every((e) => e.BookPage === 'mat.169')).toBe(true);
    expect(one('Miscellaneous Components', 'Power Cord').Cost).toBe('150');
  });
});

describe('gear audit pass 3 rulings (Dean, 2026-12-18)', () => {
  const data = loadSR3Gear();
  test('AP grenades use the flechette rules: +1 Damage Level and (f) (SR3 p. 116, CC p. 41)', () => {
    const dmg = (n) => data.Grenades.entries.find((e) => e.Name === n).Damage;
    expect(dmg('Offensive AP Grenade')).toBe('10D(f)');
    expect(dmg('Defensive AP Minigrenade')).toBe('10D(f)');
    expect(dmg('IPE Offensive AP Grenade (A)')).toBe('15D(f)');
  });
  test('CC firearm modifications are sold through the weapon mods editor, not the catalog', () => {
    expect(data['Firearms Accessories'].entries.filter((e) => /^cc\.8[0-3]$/.test(e.BookPage))).toHaveLength(0);
  });
  test('smart shades double the cost after the low-light/infrared option (SR3 p. 281)', () => {
    const cost = (n) => data['Firearms Accessories'].entries.find((e) => e.Name === n).Cost;
    expect(cost('Smart Shades (low-light)')).toBe('8000');
    expect(cost('Smart Shades, Smartlink-2 (infrared)')).toBe('9000');
  });
});

test('credstick tiers are forged sticks at SR3 p. 239 forgery prices (Dean, 2026-12-18)', () => {
  const sticks = loadSR3Gear().Credstick.entries;
  expect(sticks.find((e) => e.Name === 'Forged Credstick (Gold) [5]').Cost).toBe('25000');
  expect(sticks.some((e) => /^(Standard|Silver|Gold|Platinum|Ebony) Credstick/.test(e.Name))).toBe(false);
});

describe('State of the Art pass (2026-12-18)', () => {
  const data = loadSR3Gear();
  const find = (cat, name) => data[cat].entries.find((e) => e.Name === name);
  test('SOTA 2064 p. 37: universal receivers and RF trackers cost Rating x base', () => {
    expect(find('Stuff With Ratings', 'Universal Receiver [4]').Cost).toBe('1000');
    expect(find('Stuff With Ratings', 'RF Tracker [10]').Cost).toBe('2000');
    expect(find('Stuff With Ratings', 'RF Tracker, Extra Sensitive (10x) [3]').Cost).toBe('3000');
  });
  test('SOTA 2063 p. 28: Cross Biomedical Ident Deluxe is 12/1 month', () => {
    expect(find('Surveillance and Security', 'DNA Scanner, Cross Biomedical Ident Deluxe (Rating 9)').Availability).toBe('12/1month');
  });
  test('SOTA 2064 p. 98: one Jupiter Taser Club', () => {
    expect(data.Firearms.entries.filter((e) => e.Name === 'Jupiter Taser Club(Tasr)')).toHaveLength(1);
  });
  test('SOTA 2063 genetech in Bioware: genetic correction 60,000¥, DNA masking 4-6 at 10/21 days (pp. 26, 28)', () => {
    const bw = JSON.stringify(require('../data/SR3/Bioware.json'));
    expect(bw).not.toMatch(/"Correction \(small\)"[^}]*"Cost":"30000"/);
    expect(bw).toMatch(/"DNA Masking\[5\]"[^}]*"10\/21 days"/);
  });
});
