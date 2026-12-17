import { render } from '@testing-library/react';
import EdgesFlawsPanel from './EdgesFlawsPanel';

describe('EdgesFlawsPanel', () => {
  test('warns about Edges and Flaws that break the book rules', () => {
    const { getByText } = render(
      <EdgesFlawsPanel
        edges={[{ id: 'human-looking', name: 'Human-Looking', cost: 1, type: 'edge' }]}
        flaws={[
          { id: 'blind', name: 'Blind', cost: -6, type: 'flaw' },
          { id: 'color-blind', name: 'Color Blind', cost: -1, type: 'flaw' },
        ]}
        cgmethod="pointbuy"
        race="Troll"
        magicalChoice="None"
        onChangeEdges={jest.fn()}
        onChangeFlaws={jest.fn()}
      />
    );
    expect(getByText('Blind and Color Blind cannot be taken together.')).toBeTruthy();
    expect(getByText(/Only elves, dwarfs and orks can take Human-Looking/)).toBeTruthy();
  });
});
