import { calcEssenceSpent, calcEssence, magicFromEssence, isAwakened } from './essence';

describe('essence', () => {
  test('sums cyberware Essence costs', () => {
    expect(calcEssenceSpent([])).toBe(0);
    expect(calcEssence([{ EssCost: '0.02' }])).toBe(5.98);
    expect(calcEssence([{ EssCost: 1.4 }, { EssCost: '0.5' }])).toBe(4.1);
  });

  test('replaced cybereyes reduce eye Essence by 0.5', () => {
    const eyes = [{ Type: 'EYES', EssCost: 0.2, Replacement: true }, { Type: 'EYES', EssCost: 0.1 }, { Type: 'EYES', EssCost: 0.3 }];
    // Replacement item counts as non-eye cost (0.2); the other eye mods (0.4) are covered by the 0.5 allowance
    expect(calcEssenceSpent(eyes)).toBe(0.2);
  });

  test('Magic is Essence rounded down', () => {
    expect(magicFromEssence(6)).toBe(6);
    expect(magicFromEssence(5.98)).toBe(5);
    expect(magicFromEssence(4.1)).toBe(4);
    expect(magicFromEssence(4)).toBe(4);
    expect(magicFromEssence(0.5)).toBe(0);
    expect(magicFromEssence(-0.3)).toBe(0);
  });

  test('only awakened characters have Magic to adjust', () => {
    expect(isAwakened('Full Magician')).toBe(true);
    expect(isAwakened('Physical Adept')).toBe(true);
    expect(isAwakened('Aspected')).toBe(true);
    expect(isAwakened('None')).toBe(false);
    expect(isAwakened('Otaku')).toBe(false);
    expect(isAwakened('')).toBe(false);
    expect(isAwakened(undefined)).toBe(false);
  });
});

describe('Attributes tab shows current Essence and Magic', () => {
  // eslint-disable-next-line global-require
  const React = require('react');
  const { render } = require('@testing-library/react');
  const AttributesPanel = require('../components/AttributesPanel').default;
  const zeros = { Body: 0, Quickness: 0, Strength: 0, Charisma: 0, Willpower: 0, Intelligence: 0, Reaction: 0, Initative: 0 };

  test('Essence reflects cyberware and Magic the attribute', () => {
    const character = {
      attributes: { Body: 3, Quickness: 3, Strength: 3, Charisma: 3, Willpower: 3, Intelligence: 3, Essence: 6, Initative: 1, Magic: 4 },
      race: 'Human', raceBonuses: zeros, cyberAttributeBonuses: zeros, magicalAttributeBonuses: zeros,
      cyberware: [{ EssCost: 1.9 }], step: 'chargen', maxAttributePoints: 30, log: [],
    };
    const { container } = render(React.createElement(AttributesPanel, {
      currentCharacter: character, ChangeAttributes: jest.fn(), Edition: 'SR3', Log: [], onChangeLog: jest.fn(), onSpendKarma: jest.fn(),
    }));
    const cells = (name) => [...[...container.querySelectorAll('tbody tr')].find((tr) => tr.cells[0].textContent === name).cells].map((c) => c.textContent);
    expect(cells('Essence')[1]).toBe('4.1');
    expect(cells('Magic')[1]).toBe('4');
  });
});

describe('bioware impediment', () => {
  // eslint-disable-next-line global-require
  const { calcBioIndex, effectiveMagic } = require('./essence');
  // eslint-disable-next-line global-require
  const React = require('react');
  const { render } = require('@testing-library/react');
  const AttributesPanel = require('../components/AttributesPanel').default;
  const AttributesBlock = require('../components/Sheet/AttributesBlock').default;
  const zeros = { Body: 0, Quickness: 0, Strength: 0, Charisma: 0, Willpower: 0, Intelligence: 0, Reaction: 0, Initative: 0 };

  test('Bio Index sums bioware', () => {
    expect(calcBioIndex([])).toBe(0);
    expect(calcBioIndex([{ BioIndex: '0.8' }, { BioIndex: 0.5 }])).toBe(1.3);
  });

  test('effective Magic is Magic minus Bio Index, rounded down, never below 0', () => {
    // SR3 with the M&M errata: Bio Index ÷ 2, combined with Essence before rounding
    expect(effectiveMagic(6, 0)).toBe(6);
    expect(effectiveMagic(5, 1, { essence: 5.8 })).toBe(5);   // errata example
    expect(effectiveMagic(5, 2, { essence: 5.8 })).toBe(4);   // errata example
    expect(effectiveMagic(6, 1.3, { essence: 6 })).toBe(5);
    expect(effectiveMagic(6, 1)).toBe(6);                     // no Essence given: floor(1 ÷ 2) = 0
    expect(effectiveMagic(2, 6, { essence: 2 })).toBe(0);
    // SR2 keeps the old rule
    expect(effectiveMagic(6, 1.3, { edition: 'SR2' })).toBe(4);
    expect(effectiveMagic(2, 3.5, { edition: 'SR2' })).toBe(0);
  });

  test('Attributes tab keeps Magic but shows the bioware-reduced total', () => {
    const character = {
      attributes: { Body: 3, Quickness: 3, Strength: 3, Charisma: 3, Willpower: 3, Intelligence: 3, Essence: 6, Initative: 1, Magic: 6 },
      race: 'Human', raceBonuses: zeros, cyberAttributeBonuses: zeros, magicalAttributeBonuses: zeros,
      cyberware: [], bioware: [{ BioIndex: 1.3 }], step: 'chargen', maxAttributePoints: 30, log: [],
    };
    const { container } = render(React.createElement(AttributesPanel, {
      currentCharacter: character, ChangeAttributes: jest.fn(), Edition: 'SR3', Log: [], onChangeLog: jest.fn(), onSpendKarma: jest.fn(),
    }));
    const row = [...container.querySelectorAll('tbody tr')].find((tr) => tr.cells[0].textContent === 'Magic');
    expect(row.cells[1].textContent).toBe('6');
    // M&M errata: Bio Index ÷ 2 combined with Essence 6 → 6 − 0.65 = 5.35 → 5
    expect(row.cells[row.cells.length - 1].textContent).toBe('5Bioware: Bio Index 1.3');
  });

  test('sheet Attributes block shows effective Magic as the total', () => {
    const attributes = { Body: 3, Quickness: 3, Strength: 3, Charisma: 3, Intelligence: 3, Willpower: 3, Magic: 6 };
    const { container } = render(React.createElement(AttributesBlock, { attributes, bioIndex: 1.3 }));
    const row = [...container.querySelectorAll('tbody tr')].find((tr) => tr.cells[0].textContent === 'Magic');
    expect([...row.cells].map((c) => c.textContent)).toEqual(['Magic', '6', '5']);
  });
});
