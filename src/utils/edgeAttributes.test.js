import {
  matchAttribute,
  getEdgeAttributeBonuses,
  edgeAttributeBonus,
  getExceptionalAttributeBonuses,
  exceptionalAttributeBonus,
} from './edgeAttributes';

describe('edgeAttributes', () => {
  test('matches attribute names and common abbreviations', () => {
    expect(matchAttribute('Strength')).toBe('Strength');
    expect(matchAttribute('quickness')).toBe('Quickness');
    expect(matchAttribute('INT')).toBe('Intelligence');
    expect(matchAttribute('wil')).toBe('Willpower');
    expect(matchAttribute('Magic')).toBeNull();
    expect(matchAttribute('')).toBeNull();
  });

  test('Bonus Attribute Point gives +1 to one attribute only', () => {
    const character = {
      edges: [
        { id: 'bonus-attribute-point', note: 'Body' },
        { id: 'bonus-attribute-point', note: 'Strength' },
      ],
    };
    expect(getEdgeAttributeBonuses(character)).toEqual({ Body: 1 });
    expect(edgeAttributeBonus(character, 'Strength')).toBe(0);
    expect(getEdgeAttributeBonuses({ edges: [] })).toEqual({});
    expect(getEdgeAttributeBonuses({})).toEqual({});
  });

  test('Exceptional Attribute raises the limit of each chosen attribute by 1', () => {
    const character = {
      edges: [
        { id: 'exceptional-attribute', note: 'Quickness' },
        { id: 'exceptional-attribute', note: 'Quickness' },
        { id: 'exceptional-attribute', note: 'Charisma' },
        { id: 'bonus-attribute-point', note: 'Body' },
      ],
    };
    expect(getExceptionalAttributeBonuses(character)).toEqual({ Quickness: 1, Charisma: 1 });
    expect(exceptionalAttributeBonus(character, 'Body')).toBe(0);
  });
});

describe('sheet AttributesBlock', () => {
  // eslint-disable-next-line global-require
  const React = require('react');
  const { render } = require('@testing-library/react');
  const AttributesBlock = require('../components/Sheet/AttributesBlock').default;

  test('adds the edge bonus to the total', () => {
    const attributes = { Body: 3, Quickness: 4, Strength: 4, Charisma: 2, Intelligence: 5, Willpower: 4 };
    const { container } = render(
      React.createElement(AttributesBlock, { attributes, edgeBonuses: { Strength: 1 } })
    );
    const strength = [...container.querySelectorAll('tbody tr')].find((tr) => tr.cells[0].textContent === 'Strength');
    expect([...strength.cells].map((c) => c.textContent)).toEqual(['Strength', '4', '5']);
  });
});
