// Martial arts style modifiers (Cannon Companion pp. 88-90), read from the page images.
// A character who knows a style at Rating 2 or higher gains both its advantages and its
// disadvantages whenever using that skill (CC p. 88). Brawling has none.
// Styles in parentheses in the book have the same game effects (CC p. 88); they are listed here
// as aliases so every name in ActiveSkills.json finds its rules.

export const STYLE_MODIFIER_MIN_RATING = 2;

export const MARTIAL_ART_STYLES = {
  Aikido: {
    aliases: ['Jujitsu', 'Sambo'],
    page: 88,
    advantages: ['+1 die when using the Throw maneuver.', 'Subduing combat target number modifier is +1 instead of +2 (see CC p. 86).'],
    disadvantages: ['-1 die when initiating a melee engagement (when the attacker).'],
  },
  'Arnis De Mano': {
    aliases: ['Escrima', 'Kali'],
    page: 88,
    advantages: ['Instead of choosing an Arnis De Mano maneuver, may use one already learned Arnis De Mano maneuver with the Clubs or Edged Weapons skill (each melee weapon skill counts as a separate maneuver).'],
    disadvantages: ['-1 die when using the Charging option.', 'Persecuted in Japanese domains and by some Japanacorps and Yakuza groups; flaunting the style there may earn a 2-point Hunted Flaw (SRComp p. 30).'],
  },
  Brawling: {
    aliases: ['Boxing', 'Pitfighting'],
    page: 88,
    advantages: ['No style modifiers. Can be raised to any level without buying maneuvers (CC p. 90).'],
    disadvantages: [],
  },
  Capoeira: {
    aliases: ['Carromeleg'],
    page: 89,
    advantages: ['+1 die when using the Kick Attack and Ground Fighting maneuvers.'],
    disadvantages: ['-1 die in tightly enclosed areas or anywhere full movement is restricted.'],
    note: 'Carromeleg replaces the Herding maneuver with Focus Will.',
  },
  Karate: {
    aliases: ['Kenpo'],
    page: 89,
    advantages: ['+1 die when using the Full Defense option or the Full Offense maneuver.'],
    disadvantages: ['-2 dice when using the Subduing Combat option.'],
  },
  'Kung Fu': {
    aliases: ['Hwarang-do', 'Wushu'],
    page: 89,
    advantages: [
      'Instead of choosing a Kung Fu maneuver, may use one already learned Kung Fu maneuver with the Pole Arms or Edged Weapons skill (each melee weapon skill counts as a separate maneuver).',
      'Opponents add +1 to their target number for Knockdown Tests from a Kung Fu strike (SR3 p. 124).',
    ],
    disadvantages: ['-1 die when using the Subduing Combat or Full Defense options.'],
  },
  'Muay Thai': {
    aliases: ['Kickboxing', 'Savate'],
    page: 89,
    advantages: ['+2 dice when using the Kick Attack maneuver.'],
    disadvantages: ['-1 die in tightly enclosed areas or anywhere full movement is restricted.'],
  },
  Ninjutsu: {
    aliases: [],
    page: 89,
    advantages: ['Instead of choosing a Ninjutsu maneuver, may use one previously learned Ninjutsu maneuver with Clubs, Cyber-Implant Weaponry, Edged Weapons, Pole Arms/Staffs or Whips (each melee weapon skill counts as a separate maneuver).'],
    disadvantages: ['Must have sworn loyalty to a ninja clan or learned from a renegade: take a 2-point Day Job Flaw that pays no nuyen (SRComp p. 26) or a 2-point Hunted Flaw (SRComp p. 30). The Flaw gives no points but counts as one of the five Flaws allowed at creation.'],
    requiredFlaw: { options: ['Day Job', 'Hunted'], points: 2 },
  },
  'Pentjak-Silat': {
    aliases: [],
    page: 90,
    advantages: [
      'Instead of choosing a Pentjak-Silat maneuver, may use one previously learned Pentjak-Silat maneuver with Cyber-Implant Weaponry or Edged Weapons (each melee weapon skill counts as a separate maneuver).',
      '+1 die when using the Called Shot option.',
    ],
    disadvantages: ['-3 dice when using the Subduing Combat option.'],
  },
  'Tae Kwon Do': {
    aliases: ['Hapkido'],
    page: 90,
    advantages: ['May use the Kick Attack maneuver with the Called Shot, Charging, Disarming or Knockdown Attack options.'],
    disadvantages: ['-1 die when using the Called Shot option.'],
  },
  "Tai Chi Ch'uan": {
    aliases: ['Tai Chi Wu', 'Tai Chi Chen'],
    page: 90,
    advantages: ['Focus Will and Focus Strength maneuvers need only a Simple Action.'],
    disadvantages: ['-2 dice when using the Charging option.'],
  },
  Wildcat: {
    aliases: [],
    page: 90,
    advantages: ['Called Shot target number penalty is only +2.'],
    disadvantages: ['-3 dice when using the Subduing Combat option.'],
  },
};

const stripPrefix = (name) => String(name ?? '').replace(/^MA:\s*/, '').trim().toLowerCase();

// "MA:Kenpo" -> { style: 'Karate', ...rules }; null for an unknown style.
export function styleRules(styleName) {
  const key = stripPrefix(styleName);
  for (const [style, rules] of Object.entries(MARTIAL_ART_STYLES)) {
    if (style.toLowerCase() === key || rules.aliases.some((a) => a.toLowerCase() === key)) {
      return { style, ...rules };
    }
  }
  return null;
}

// Style modifiers apply only at Rating 2 or higher (CC p. 88).
export const styleModifiersActive = (rating) => (parseInt(rating, 10) || 0) >= STYLE_MODIFIER_MIN_RATING;

// Ninjutsu needs a 2-point Day Job or Hunted Flaw (CC p. 90). Returns a warning, or null.
export function requiredFlawProblem(styleName, flaws = []) {
  const rules = styleRules(styleName);
  if (!rules?.requiredFlaw) return null;
  const has = (flaws ?? []).some((f) => rules.requiredFlaw.options.some((o) => String(f?.name ?? '').toLowerCase().startsWith(o.toLowerCase())));
  if (has) return null;
  return `${rules.style} needs a ${rules.requiredFlaw.points}-point ${rules.requiredFlaw.options.join(' or ')} Flaw, which gives no points (CC p. ${rules.page}). Add it on the Edges & Flaws tab.`;
}
