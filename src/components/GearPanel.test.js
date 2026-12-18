import { fireEvent, render, screen } from '@testing-library/react';
import GearPanel from './GearPanel';
import { useGearData } from '../utils/gearData';

jest.mock('../utils/gearData', () => ({ useGearData: jest.fn() }));

const props = { Gear: [], Edition: 'SR3', BooksFilter: ['sr3'], onChangeCash: () => {}, onChangeGear: () => {}, step: 'gear' };

describe('GearPanel loading', () => {
  test('shows a loading note until the gear list arrives', () => {
    useGearData.mockReturnValue({ data: null, error: null });
    render(<GearPanel {...props} />);
    expect(screen.getByText(/Loading gear/)).toBeInTheDocument();
  });

  test('says so if the gear list fails to load', () => {
    useGearData.mockReturnValue({ data: null, error: new Error('offline') });
    render(<GearPanel {...props} />);
    expect(screen.getByRole('alert')).toHaveTextContent(/Couldn't load the gear list/);
  });

  test('renders the catalog once loaded, asking for this edition', () => {
    const data = {
      'Melee weapons': { Name: 'Melee weapons', attributes: ['Name', 'Cost'], entries: [{ Name: 'Katana', Cost: '1000', BookPage: 'sr3.275' }] },
    };
    useGearData.mockReturnValue({ data, error: null });
    render(<GearPanel {...props} />);
    expect(useGearData).toHaveBeenCalledWith('SR3');
    expect(screen.queryByText(/Loading gear/)).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Search all gear'), { target: { value: 'katana' } });
    expect(screen.getByText('Katana')).toBeInTheDocument();
  });
});
