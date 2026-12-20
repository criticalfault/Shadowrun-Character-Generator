import Cyberware from '../data/SR3/Cyberware.json';
import Bioware from '../data/SR3/Bioware.json';
import { implantRating, implantBaseName, buildImplantRows, ratingOptions, CYBER_GROUPS, BIO_GROUPS } from './implantCatalog';

describe('implant catalog', () => {
  test('reads the rating wherever it sits in the name', () => {
    expect(implantRating('Wired Reflexes [2]')).toBe(2);
    expect(implantRating('Cyberliver[3]T-MAXX')).toBe(3);
    expect(implantBaseName('Cyberliver[3]T-MAXX')).toBe('Cyberliver T-MAXX');
    expect(implantBaseName('Symbiotes[2](70%)')).toBe('Symbiotes');
    expect(implantBaseName('Ruthenium Skin Implants [2]  1')).toBe('Ruthenium Skin Implants');
    expect(implantBaseName('Skillwires [3] MP 54')).toBe('Skillwires');
  });

  test('every item lands in exactly one row', () => {
    [Cyberware, Bioware].forEach((data) => Object.entries(data).forEach(([cat, items]) => {
      const rows = buildImplantRows(items, cat);
      expect(rows.reduce((n, r) => n + r.items.length, 0)).toBe(items.length);
    }));
  });

  test('repeated ratings get full names in the picker', () => {
    const row = buildImplantRows(Cyberware.BODYWARE, 'BODYWARE').find((r) => r.base === 'Skillwires');
    expect(ratingOptions(row)).toContain('Skillwires [3] MP 54');
  });

  test('every data category is in the browse tree', () => {
    const tree = (groups) => groups.flatMap((g) => g.categories);
    expect(Object.keys(Cyberware).filter((c) => !tree(CYBER_GROUPS).includes(c))).toEqual([]);
    expect(Object.keys(Bioware).filter((c) => !tree(BIO_GROUPS).includes(c))).toEqual([]);
  });
});
