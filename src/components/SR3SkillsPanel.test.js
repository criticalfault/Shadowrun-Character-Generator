import { render, within } from '@testing-library/react';
import SR3SkillsPanel from './SR3SkillsPanel';

// Mock character data for testing
const mockCharacter = {
  attributes: {
    Body: 3,
    Quickness: 4,
    Strength: 3,
    Charisma: 3,
    Willpower: 3,
    Intelligence: 4,
  },
  skills: [],
};

describe('SR3SkillsPanel Component', () => {
  const mockUpdateSkills = jest.fn();

  test('renders without crashing', () => {
    const { container } = render(
      <SR3SkillsPanel
        currentCharacter={mockCharacter}
        characterSkills={[]}
        onUpdateSkills={mockUpdateSkills}
        activeSkillPoints={34}
        KnowledgeSkillsMax={20}
        LanguageSkillsMax={6}
      />
    );
    expect(container).toBeTruthy();
  });
});
describe('SR3SkillsPanel custom knowledge skills', () => {
  // eslint-disable-next-line global-require
  const { screen, fireEvent } = require('@testing-library/react');
  const setup = (characterSkills = []) => {
    const onUpdateSkills = jest.fn();
    render(
      <SR3SkillsPanel
        currentCharacter={{ ...mockCharacter, skills: characterSkills }}
        characterSkills={characterSkills}
        onUpdateSkills={onUpdateSkills}
        activeSkillPoints={34}
        KnowledgeSkillsMax={20}
        LanguageSkillsMax={6}
      />
    );
    const knowledgeSelect = screen.getByRole('option', { name: '— Custom skill… —' }).closest('select');
    // Buttons in order: Active, Knowledge, Language
    const addKnowledge = () => fireEvent.click(screen.getAllByRole('button', { name: 'Add Skill' })[1]);
    // The panel also reports the (unchanged) skill list when it opens, so check the latest list.
    const latestSkills = () => onUpdateSkills.mock.calls.at(-1)?.[0] ?? [];
    return { onUpdateSkills, knowledgeSelect, addKnowledge, latestSkills };
  };

  test('adds a custom skill with the category prefix', () => {
    const { onUpdateSkills, knowledgeSelect, addKnowledge } = setup();
    fireEvent.change(knowledgeSelect, { target: { value: '__custom__' } });
    fireEvent.change(screen.getByLabelText('Custom knowledge skill name'), { target: { value: '  Seattle Bars ' } });
    addKnowledge();
    expect(onUpdateSkills).toHaveBeenCalledWith([
      expect.objectContaining({ name: 'ST:Seattle Bars', type: 'Knowledge', attribute: 'INT', rating: 1, custom: true }),
    ]);
  });

  test('requires a name', () => {
    const { knowledgeSelect, addKnowledge, latestSkills } = setup();
    fireEvent.change(knowledgeSelect, { target: { value: '__custom__' } });
    addKnowledge();
    expect(latestSkills().filter((sk) => sk.type === 'Knowledge')).toEqual([]);
    expect(screen.getByText('Type a name for the custom skill.')).toBeTruthy();
  });

  test("won't add a duplicate", () => {
    const existing = [{ name: 'ST:Seattle Bars', type: 'Knowledge', rating: 2, cost: 2, attribute: 'INT', custom: true }];
    const { knowledgeSelect, addKnowledge, latestSkills } = setup(existing);
    fireEvent.change(knowledgeSelect, { target: { value: '__custom__' } });
    fireEvent.change(screen.getByLabelText('Custom knowledge skill name'), { target: { value: 'seattle bars' } });
    addKnowledge();
    expect(latestSkills().filter((sk) => /seattle bars/i.test(sk.name))).toHaveLength(1);
    expect(screen.getByText('ST:seattle bars is already on the character.')).toBeTruthy();
  });

  test('built-in knowledge skills still work', () => {
    const { addKnowledge, latestSkills } = setup();
    addKnowledge();
    const added = latestSkills().find((sk) => sk.name === 'ST:Arms Dealers');
    expect(added).toMatchObject({ type: 'Knowledge', attribute: 'INT' });
    expect(added.custom).toBeUndefined();
  });

  test('editing a custom skill brings back its name', () => {
    const existing = [{ name: 'AC:Elven Poetry', type: 'Knowledge', rating: 3, cost: 3, attribute: 'INT', custom: true }];
    setup(existing);
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByLabelText('Custom knowledge skill name').value).toBe('Elven Poetry');
    expect(screen.getByRole('option', { name: 'Academic Skills (AC)' }).selected).toBe(true);
  });
});

describe('SR3SkillsPanel rules (2026-12-17 audit)', () => {
  // eslint-disable-next-line global-require
  const { screen, fireEvent } = require('@testing-library/react');
  const zero = { Body: 0, Quickness: 0, Strength: 0, Charisma: 0, Willpower: 0, Intelligence: 0, Reaction: 0 };
  const base = { attributes: { Body: 3, Quickness: 4, Strength: 4, Charisma: 3, Willpower: 3, Intelligence: 4 }, raceBonuses: zero, skills: [], edges: [], magicalChoice: 'None' };
  const props = (character, skills = []) => ({
    currentCharacter: character, characterSkills: skills, activeSkillPoints: 40, KnowledgeSkillsMax: 20, LanguageSkillsMax: 6,
  });
  const latest = (fn) => fn.mock.calls.at(-1)?.[0] ?? [];

  test('a Reaction-linked skill keeps its cost when attributes change (SR3 p. 57)', () => {
    const up = jest.fn();
    const { rerender } = render(<SR3SkillsPanel {...props(base)} onUpdateSkills={up} />);
    fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: 'Vehicle skills' } });
    fireEvent.change(screen.getAllByRole('combobox')[1], { target: { value: 'Car' } });
    fireEvent.change(screen.getAllByLabelText('Rating (1-6)')[0], { target: { value: '4' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Add Skill' })[0]);
    expect(latest(up).find((s) => s.name === 'Car').cost).toBe(4); // Reaction (4 + 4) / 2 = 4
    const lowerQuickness = { ...base, attributes: { ...base.attributes, Quickness: 2, Body: 4 } };
    rerender(<SR3SkillsPanel {...props(lowerQuickness, latest(up))} onUpdateSkills={up} />);
    expect(latest(up).find((s) => s.name === 'Car').cost).toBe(5); // Reaction 3: 3 + 2 x 1
  });

  test('a mundane character can\'t buy Sorcery', () => {
    const up = jest.fn();
    render(<SR3SkillsPanel {...props(base)} onUpdateSkills={up} />);
    fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: 'Magical skills' } });
    fireEvent.change(screen.getAllByRole('combobox')[1], { target: { value: 'Sorcery' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Add Skill' })[0]);
    expect(latest(up).find((s) => s.name === 'Sorcery')).toBeUndefined();
    expect(screen.getByText(/needs a Magic Rating above 0/)).toBeTruthy();
  });

  test('martial arts are no longer in the active skill categories', () => {
    render(<SR3SkillsPanel {...props(base)} onUpdateSkills={jest.fn()} />);
    const categories = [...screen.getAllByRole('combobox')[0].options].map((o) => o.value);
    expect(categories).not.toContain('Martial Arts(MA)');
  });

  test('Martial Arts section: style, rating changes and maneuver limits (CC p. 90)', () => {
    const up = jest.fn();
    render(<SR3SkillsPanel {...props(base)} onUpdateSkills={up} />);
    fireEvent.change(screen.getByLabelText('Martial arts style'), { target: { value: 'MA:Wildcat' } });
    fireEvent.change(screen.getByLabelText('Martial arts rating'), { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add Style' }));
    expect(latest(up).find((s) => s.name === 'MA:Wildcat')).toMatchObject({ rating: 3, cost: 3, attribute: 'STR', type: 'Active' });
    expect(screen.getByText(/Maneuvers 0\/1/)).toBeTruthy();

    // raise to 4: now needs one maneuver
    fireEvent.click(screen.getByRole('button', { name: 'Raise MA:Wildcat' }));
    expect(latest(up).find((s) => s.name === 'MA:Wildcat')).toMatchObject({ rating: 4, cost: 4 });
    expect(screen.getByText(/Wildcat 4 needs at least 1 maneuver/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Add Maneuver' }));
    const maneuvers = latest(up).filter((s) => s.type === 'Maneuver');
    expect(maneuvers).toHaveLength(1);
    expect(maneuvers[0]).toMatchObject({ style: 'MA:Wildcat', cost: 2 });
    expect(screen.queryByText(/needs at least/)).toBeNull();

    // two maneuvers at rating 4, then lowering to 3 is blocked until one is removed
    fireEvent.click(screen.getByRole('button', { name: 'Add Maneuver' }));
    expect(latest(up).filter((s) => s.type === 'Maneuver')).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Add Maneuver' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Lower MA:Wildcat' }));
    expect(latest(up).find((s) => s.name === 'MA:Wildcat').rating).toBe(4);
    expect(screen.getByText(/Remove a MA:Wildcat maneuver first/)).toBeTruthy();

    // removing the style removes its maneuvers
    fireEvent.click(within(screen.getByTestId('style-MA:Wildcat')).getAllByRole('button', { name: 'Remove' })[0]);
    expect(latest(up).find((s) => s.name === 'MA:Wildcat')).toBeUndefined();
    expect(latest(up).filter((s) => s.type === 'Maneuver')).toHaveLength(0);
  });

  test('languages show Read/Write at half rating', () => {
    const skills = [{ name: 'English', type: 'Language', rating: 5, cost: 6, attribute: 'INT', specialization: '' }];
    render(<SR3SkillsPanel {...props(base, skills)} onUpdateSkills={jest.fn()} />);
    expect(screen.getByText('Read/Write 2')).toBeTruthy();
  });

  test('Uneducated characters can\'t add Academic knowledge skills', () => {
    const up = jest.fn();
    render(<SR3SkillsPanel {...props({ ...base, edges: [{ id: 'uneducated' }] })} onUpdateSkills={up} />);
    const knowledgeCategory = screen.getAllByRole('combobox').find((c) => [...c.options].some((o) => o.value === 'Academic Skills (AC)'));
    fireEvent.change(knowledgeCategory, { target: { value: 'Academic Skills (AC)' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Add Skill' })[1]);
    expect(latest(up).filter((s) => s.type === 'Knowledge')).toHaveLength(0);
    expect(screen.getByText(/Uneducated characters can't start with Academic/)).toBeTruthy();
  });
});
