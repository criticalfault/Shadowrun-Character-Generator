import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import CyberwarePanel from './CyberwarePanel';

const baseProps = {
  Cyberware: [], Bioware: [], Powers: [], Edition: 'SR3', Essence: 6,
  onChangeCash: jest.fn(), onChangeCyberware: jest.fn(), onChangeBioware: jest.fn(),
  onChangeEssence: jest.fn(), onChangeBodyIndex: jest.fn(), onChangeCyberAttributes: jest.fn(),
  BooksFilter: ['sr3', 'mm'],
};

describe('Cyberware tab grades', () => {
  test('SR3 character creation: beta and delta are disabled (SR3 p. 61, M&M p. 45)', () => {
    render(<CyberwarePanel {...baseProps} step="chargen" />);
    expect(screen.getByLabelText('Standard')).not.toBeDisabled();
    expect(screen.getByLabelText('Alpha')).not.toBeDisabled();
    expect(screen.getByLabelText('Beta')).toBeDisabled();
    expect(screen.getByLabelText('Delta')).toBeDisabled();
    expect(screen.getByText(/Availability limit: 8/)).toBeInTheDocument();
  });

  test('after finalization every grade is available', () => {
    render(<CyberwarePanel {...baseProps} step="finalized" />);
    expect(screen.getByLabelText('Beta')).not.toBeDisabled();
    expect(screen.getByLabelText('Delta')).not.toBeDisabled();
  });

  test('used is not offered for deltaware', () => {
    render(<CyberwarePanel {...baseProps} step="finalized" />);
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
