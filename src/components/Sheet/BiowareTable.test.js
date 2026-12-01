import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import BiowareTable from './BiowareTable';

const screenItem = { Name: 'Nephritic Screen', BioIndex: '0.4', Type: 's', BookPage: 'mm.067' };

describe('sheet BiowareTable stress', () => {
  test('+ adds a Stress Point', () => {
    const onChangeBioware = jest.fn();
    render(<BiowareTable bioware={[screenItem]} character={{}} onChangeBioware={onChangeBioware} />);
    fireEvent.click(screen.getByLabelText('Add Stress to Nephritic Screen'));
    expect(onChangeBioware).toHaveBeenCalledWith([{ ...screenItem, StressPoints: 1 }]);
  });

  test('shows level, stress test and cumulative effects', () => {
    const item = {
      ...screenItem,
      StressPoints: 4,
      StressEffects: { Light: 'filters out nutrients', Moderate: 'Power reduction bonus no longer applies' },
    };
    render(<BiowareTable bioware={[item]} character={{}} onChangeBioware={jest.fn()} />);
    expect(screen.getByText('Moderate')).toBeTruthy();
    expect(screen.getByText('2d6 vs TN 4')).toBeTruthy();
    expect(screen.getByText('Light Stress: filters out nutrients')).toBeTruthy();
    expect(screen.getByText('Moderate Stress: Power reduction bonus no longer applies')).toBeTruthy();
    expect(screen.getByText(/Bioware Stress: Nephritic Screen \(Moderate\)/)).toBeTruthy();
  });

  test('without effect data, points to the book page', () => {
    const unknown = { Name: 'Made-up Gland', BioIndex: '0.3', Type: 's', BookPage: 'mm.099', StressPoints: 1 };
    render(<BiowareTable bioware={[unknown]} character={{}} />);
    expect(screen.getByText('Light Stress: see item description (mm.099)')).toBeTruthy();
    expect(screen.queryByLabelText('Add Stress to Made-up Gland')).toBeNull();
  });

  test('existing implants pick up stress effects from the data', () => {
    render(<BiowareTable bioware={[{ ...screenItem, StressPoints: 3 }]} character={{}} />);
    expect(screen.getByText(/^Moderate Stress: The filter is overloaded/)).toBeTruthy();
  });

  test('a failed Stress Test is Deadly', () => {
    render(<BiowareTable bioware={[{ ...screenItem, StressPoints: 2, StressFailed: true }]} character={{}} onChangeBioware={jest.fn()} />);
    expect(screen.getByText('Deadly (failed)')).toBeTruthy();
  });

  test('shows drawbacks and compatibility warnings', () => {
    const character = { cyberware: [{ Name: 'Eyes, Low-Light', Type: 'EYES', EssCost: 0.2 }] };
    render(<BiowareTable bioware={[{ Name: "Cat's Eyes", BioIndex: '0.2', Type: 's' }]} character={character} />);
    expect(screen.getByText('Bio Index 0.2 / Essence Index 8.8')).toBeTruthy();
    expect(screen.getByText("Cat's Eyes is not compatible with cybereyes or retinal modifications.")).toBeTruthy();
    expect(screen.getByText('Lesser Immunity: +1 Power to diseases, drugs and toxins resisted.')).toBeTruthy();
  });
});
