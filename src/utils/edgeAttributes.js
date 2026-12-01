// Attribute effects of SR3 edges (Shadowrun Companion):
//   Bonus Attribute Point  - +1 to one Physical or Mental attribute (one per character).
//                            Free: it doesn't use attribute points. Added like a racial modifier.
//   Exceptional Attribute  - +1 to one attribute's Racial Modified Limit and maximum.
// The chosen attribute is stored in the edge's `note`.

export const EDGE_ATTRIBUTES = ['Body', 'Quickness', 'Strength', 'Charisma', 'Intelligence', 'Willpower'];

const ABBREVIATIONS = { BOD: 'Body', QCK: 'Quickness', QUI: 'Quickness', STR: 'Strength', CHA: 'Charisma', INT: 'Intelligence', WIL: 'Willpower' };

// Map free text ("str", "Strength", "QCK") to an attribute name, or null.
export const matchAttribute = (text) => {
  const t = String(text ?? '').trim();
  if (!t) return null;
  const exact = EDGE_ATTRIBUTES.find((a) => a.toLowerCase() === t.toLowerCase());
  if (exact) return exact;
  const abbr = ABBREVIATIONS[t.slice(0, 3).toUpperCase()];
  return abbr && abbr.toLowerCase().startsWith(t.toLowerCase().slice(0, 3)) ? abbr : null;
};

const edgesWithId = (character, id) => (character?.edges ?? []).filter((e) => e?.id === id);

// { Strength: 1 } for a character with Bonus Attribute Point (Strength). Only one counts.
export const getEdgeAttributeBonuses = (character) => {
  const bonuses = {};
  const attr = edgesWithId(character, 'bonus-attribute-point').map((e) => matchAttribute(e.note)).find(Boolean);
  if (attr) bonuses[attr] = 1;
  return bonuses;
};

export const edgeAttributeBonus = (character, attr) => getEdgeAttributeBonuses(character)[attr] ?? 0;

// How much each attribute's racial limit / maximum is raised by Exceptional Attribute edges.
export const getExceptionalAttributeBonuses = (character) => {
  const raised = {};
  edgesWithId(character, 'exceptional-attribute').forEach((e) => {
    const attr = matchAttribute(e.note);
    if (attr) raised[attr] = 1; // one point per attribute
  });
  return raised;
};

export const exceptionalAttributeBonus = (character, attr) => getExceptionalAttributeBonuses(character)[attr] ?? 0;
