import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import MenuItem from '@mui/material/MenuItem';
import SearchableSelect from './SearchableSelect';

const items = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf'].map((Name) => ({ Name }));

function openAndPick(name) {
  fireEvent.mouseDown(screen.getByRole('combobox'));
  fireEvent.click(within(screen.getByRole('listbox')).getByText(name));
}

test('picks the right item after filtering even when renderItem uses original indexes', () => {
  const onChange = jest.fn();
  render(
    <SearchableSelect
      items={items}
      value={-1}
      onChange={onChange}
      label="Gear"
      renderItem={(item, originalIndex) => <MenuItem key={originalIndex} value={originalIndex}>{item.Name}</MenuItem>}
    />
  );
  fireEvent.change(screen.getByLabelText('Filter Gear'), { target: { value: 'o' } });
  // Matches: Bravo(1), Echo(4), Foxtrot(5), Golf(6)
  // Bravo's original index (1) is also a valid filtered position (Echo) — it must still resolve to Bravo.
  openAndPick('Bravo');
  expect(onChange).toHaveBeenCalledWith({ target: { value: 1 } });
});

test('parent-controlled filterText filters the list and hides the built-in box', () => {
  const onChange = jest.fn();
  render(<SearchableSelect items={items} value={-1} onChange={onChange} label="All Gear" filterText="ch" />);
  expect(screen.queryByLabelText('Filter All Gear')).toBeNull();
  expect(screen.getByText('2 / 7 items')).toBeInTheDocument();
  openAndPick('Echo');
  expect(onChange).toHaveBeenCalledWith({ target: { value: 4 } });
});
