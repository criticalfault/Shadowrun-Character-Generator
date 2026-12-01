import { render } from '@testing-library/react';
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
