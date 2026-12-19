import React from 'react';
import { render, screen } from '@testing-library/react';
import ActiveSkills from '../data/SR3/ActiveSkills.json';
import { styleRules, styleModifiersActive, requiredFlawProblem, MARTIAL_ART_STYLES } from './martialArts';
import MartialArtStyleRules from '../components/MartialArtStyleRules';

describe('martial arts style rules (CC pp. 88-90)', () => {
  test('every style in the skill list has rules', () => {
    const missing = ActiveSkills['Martial Arts(MA)'].map((s) => s.name).filter((n) => !styleRules(n));
    expect(missing).toEqual([]);
  });

  test('aliases share their parent style', () => {
    expect(styleRules('MA:Kenpo').style).toBe('Karate');
    expect(styleRules('MA:Sambo').style).toBe('Aikido');
    expect(styleRules('MA:Tai Chi Chen').style).toBe("Tai Chi Ch'uan");
    expect(styleRules('MA:Unknown')).toBeNull();
  });

  test('every style but Brawling has both advantages and disadvantages', () => {
    Object.entries(MARTIAL_ART_STYLES).forEach(([name, r]) => {
      expect(r.advantages.length).toBeGreaterThan(0);
      if (name !== 'Brawling') expect(r.disadvantages.length).toBeGreaterThan(0);
    });
  });

  test('modifiers apply from Rating 2', () => {
    expect(styleModifiersActive(1)).toBe(false);
    expect(styleModifiersActive(2)).toBe(true);
  });

  test('Ninjutsu needs a Day Job or Hunted Flaw', () => {
    expect(requiredFlawProblem('MA:Ninjutsu', [])).toMatch(/Day Job or Hunted/);
    expect(requiredFlawProblem('MA:Ninjutsu', [{ name: 'Hunted', cost: -2 }])).toBeNull();
    expect(requiredFlawProblem('MA:Karate', [])).toBeNull();
  });

  test('shows advantages and disadvantages, and when they are not in effect', () => {
    const { rerender } = render(<MartialArtStyleRules styleName="MA:Wildcat" />);
    expect(screen.getByText(/Called Shot target number penalty is only \+2/)).toBeInTheDocument();
    expect(screen.getByText(/-3 dice when using the Subduing Combat option/)).toBeInTheDocument();
    rerender(<MartialArtStyleRules styleName="MA:Wildcat" rating={1} />);
    expect(screen.getByText(/Not in effect yet/)).toBeInTheDocument();
  });
});
