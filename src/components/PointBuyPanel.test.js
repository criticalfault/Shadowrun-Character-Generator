import { render } from '@testing-library/react';
import PointBuyPanel from './PointBuyPanel';

const baseProps = (overrides = {}) => {
  const props = {
    Edition: 'SR3', Race: 'Human', magicalChoice: 'None', chargenCash: 5000,
    pointbuyAttributePoints: 18, pointbuySkillPoints: 27, pointbuyExtraForce: 0,
    IsOtaku: false, IsGhoul: false, IsMetaVariant: false, metaVariantType: '',
    edges: [], flaws: [],
    ...overrides,
  };
  ['ChangeMaxAttributes', 'ChangeMaxSkills', 'ChangeMagic', 'ChangeRace', 'ChangeMaxCash', 'ChangeIsOtakuOption',
    'ChangePointBuyAttributes', 'ChangePointBuySkills', 'ChangeIsGhoulOption', 'ChangeIsMetavariantOption',
    'ChangePointBuyExtraForce', 'ChangeMaxSpellPoints', 'ChangePointsRemaining', 'ChangeRaceBonuses',
    'ChangeMetaVariantType'].forEach((fn) => { props[fn] = props[fn] ?? jest.fn(); });
  return props;
};

describe('PointBuyPanel SR3 (Shadowrun Companion p. 14)', () => {
  test('aspected magicians cost 25 BP and get 35 Spell Points', () => {
    const props = baseProps({ magicalChoice: 'Aspected' });
    const { getByText } = render(<PointBuyPanel {...props} />);
    expect(getByText('Magic Cost: 25')).toBeTruthy();
    expect(props.ChangeMaxSpellPoints).toHaveBeenCalledWith(35);
  });

  test('Edges and Flaws Building Points count against the total', () => {
    const props = baseProps({ edges: [{ id: 'toughness', cost: 3 }], flaws: [{ id: 'braggart', cost: -1 }] });
    render(<PointBuyPanel {...props} />);
    // 123 - (18 x 2) - 27 - 2 = 58
    expect(props.ChangePointsRemaining).toHaveBeenLastCalledWith(58);
  });

  test('otaku start with 5,000 nuyen whatever they spend on Resources', () => {
    const props = baseProps({ IsOtaku: true, chargenCash: 90000 });
    render(<PointBuyPanel {...props} />);
    expect(props.ChangeMaxCash).toHaveBeenLastCalledWith(5000);
  });
});
