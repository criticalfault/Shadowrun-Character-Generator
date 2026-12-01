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
