import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import CyberwarePanel from './CyberwarePanel';
import CyberwareData from '../data/SR3/Cyberware.json';
import BiowareData from '../data/SR3/Bioware.json';

const baseProps = {
  Cyberware: [], Bioware: [], Powers: [], Edition: 'SR3', Essence: 6,
  onChangeCash: jest.fn(), onChangeCyberware: jest.fn(), onChangeBioware: jest.fn(),
  onChangeEssence: jest.fn(), onChangeBodyIndex: jest.fn(), onChangeCyberAttributes: jest.fn(),
  BooksFilter: ['sr3', 'mm'], CyberwareData, BiowareData,
};

// SR3 uses the catalog: search, then click a row to open its detail panel.
const pick = (search, rowName) => {
  fireEvent.change(screen.getByLabelText('Search all cyberware'), { target: { value: search } });
  fireEvent.click(screen.getAllByText(rowName)[0]);
};

describe('Cyberware tab grades', () => {
  test('SR3 character creation: beta and delta are disabled (SR3 p. 61, M&M p. 45)', () => {
    render(<CyberwarePanel {...baseProps} step="chargen" />);
    pick('datajack', 'Datajack');
    expect(screen.getByLabelText('Standard')).not.toBeDisabled();
    expect(screen.getByLabelText('Alpha')).not.toBeDisabled();
    expect(screen.getByLabelText('Beta')).toBeDisabled();
    expect(screen.getByLabelText('Delta')).toBeDisabled();
    expect(screen.getByText(/Availability limit: 8/)).toBeInTheDocument();
  });

  test('after finalization every grade is available', () => {
    render(<CyberwarePanel {...baseProps} step="finalized" />);
    pick('datajack', 'Datajack');
    expect(screen.getByLabelText('Beta')).not.toBeDisabled();
    expect(screen.getByLabelText('Delta')).not.toBeDisabled();
  });

  test('used is not offered for deltaware', () => {
    render(<CyberwarePanel {...baseProps} step="finalized" />);
    pick('datajack', 'Datajack');
    fireEvent.click(screen.getByLabelText('Delta'));
    expect(screen.getByLabelText('Used (cost x .5)')).toBeDisabled();
  });

  test('Essence shown includes the cyberears allowance', () => {
    const cw = [
      { Name: 'Ears Cyber Repl', Type: 'EARS', EssCost: 0.3, Cost: 4000, BookPage: 'sr3.299', Mods: '', Replacement: true },
      { Name: 'Ear Dampener', Type: 'EARS', EssCost: 0.1, Cost: 3500, BookPage: 'sr3.299', Mods: '' },
    ];
    render(<CyberwarePanel {...baseProps} Cyberware={cw} step="chargen" />);
    expect(screen.getByText(/Essence Points 5\.70\/6/)).toBeInTheDocument();
  });
});

describe('SR3 catalog', () => {
  test('rated items are one row with a rating picker, and Add uses the picked rating', () => {
    const onChangeCyberware = jest.fn();
    render(<CyberwarePanel {...baseProps} step="finalized" onChangeCyberware={onChangeCyberware} />);
    pick('wired reflexes', 'Wired Reflexes');
    expect(screen.getByTestId('implant-detail')).toHaveTextContent('Wired Reflexes');
    fireEvent.mouseDown(screen.getByLabelText('Rating'));
    fireEvent.click(screen.getByRole('option', { name: '2' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Cyberware' }));
    const added = onChangeCyberware.mock.calls.at(-1)[0];
    expect(added[0].Name).toMatch(/Wired Reflexes\s*\[2\]/);
    expect(added[0].Type).toBe('BODYWARE');
  });

  test('books that are turned off are hidden', () => {
    render(<CyberwarePanel {...baseProps} step="finalized" BooksFilter={['sr3']} />);
    fireEvent.change(screen.getByLabelText('Search all cyberware'), { target: { value: 'autoinjector' } });
    expect(screen.getByText(/No cyberware matches/)).toBeInTheDocument();
  });

  test('bioware: pick, cultured option, add', () => {
    const onChangeBioware = jest.fn();
    render(<CyberwarePanel {...baseProps} step="finalized" onChangeBioware={onChangeBioware} />);
    fireEvent.change(screen.getByLabelText('Search all bioware'), { target: { value: 'muscle toner' } });
    const row = screen.getAllByText('Muscle Toner').find((el) => el.closest('tr'));
    fireEvent.click(row);
    fireEvent.click(screen.getByLabelText(/^Cultured/));
    fireEvent.click(screen.getByRole('button', { name: 'Add Bioware' }));
    const added = onChangeBioware.mock.calls.at(-1)[0];
    expect(added[0].Name).toMatch(/Muscle Toner/);
    expect(added[0].Grade).toBe('cultured');
  });

  test('SR2 keeps the old dropdowns', () => {
    render(<CyberwarePanel {...baseProps} Edition="SR2" step="chargen" BooksFilter={['sr2']} />);
    expect(screen.queryByLabelText('Search all cyberware')).toBeNull();
    expect(screen.getByLabelText('Standard')).toBeInTheDocument();
  });
});
