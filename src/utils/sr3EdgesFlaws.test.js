import data from '../data/SR3/EdgesAndFlaws.json';
import { whyCannotAdd, edgesFlawsProblems } from './sr3EdgesFlaws';

const edge = (id) => data.edges.find((e) => e.id === id);
const flaw = (id) => data.flaws.find((e) => e.id === id);
const pick = (def, note) => ({ id: def.id, name: def.name, cost: def.cost ?? def.costOptions[0].value, note });

describe('Edges & Flaws data (Shadowrun Companion p. 31 tables)', () => {
  const values = {
    'bonus-attribute-point': [2], 'exceptional-attribute': [2], aptitude: [4], 'home-ground': [2],
    'adrenaline-surge': [2], 'double-jointed': [1], 'high-pain-tolerance': [2], 'lightning-reflexes': [2, 4, 6],
    'natural-immunity': [1, 3], 'night-vision': [2, 1], 'quick-healer': [2], 'resistance-to-pathogens': [1],
    'resistance-to-toxins': [1], toughness: [3], 'water-sprite': [1], 'will-to-live': [1, 2, 3], bravery: [1],
    'college-education': [1], 'common-sense': [2], perceptive: [3], 'perfect-time': [1], 'photographic-memory': [3],
    'sense-of-direction': [1], 'spike-resistance': [2, 4], 'technical-school-education': [1], 'animal-empathy': [2],
    blandness: [2], connected: [3, 5], 'extra-contact': [1], 'friendly-face': [1], 'friends-abroad': [3],
    'friends-in-high-places': [2], 'good-looking-knows-it': [1], 'good-reputation': [1, 2], 'human-looking': [1],
    'astral-chameleon': [2], 'focused-concentration': [2], 'magic-resistance': [1, 2, 3, 4], 'poor-link': [2],
    'spirit-affinity': [2], codeslinger: [2], cracker: [4], 'natural-hardening': [4], daredevil: [3],
    'pirate-family': [3], 'vehicle-empathy': [2],
    incompetence: [-2], 'computer-illiterate': [-3], allergy: [-2, -3, -4, -5], 'bio-rejection': [-5, -2],
    blind: [-6, -2], 'borrowed-time': [-6], 'color-blind': [-1], deaf: [-3, -1], infirm: [-1, -2, -3, -4, -5],
    'low-pain-tolerance': [-4], 'night-blindness': [-2, -1], paraplegic: [-3], quadriplegic: [-6],
    'sensitive-system': [-3, -2], 'weak-immune-system': [-1], amnesia: [-2, -3, -4, -5], 'combat-monster': [-1],
    'combat-paralysis': [-4], flashbacks: [-4], illiterate: [-3], impulsive: [-2], oblivious: [-2], pacifist: [-2],
    phobia: [-2, -3, -4, -5], 'sea-legs': [-2], 'sea-madness': [-4], 'sensitive-neural-structure': [-2, -4],
    'simsense-vertigo': [-2, -4], 'total-pacifist': [-5], uneducated: [-2], vindictive: [-2],
    'bad-reputation': [-1, -2, -3, -4], braggart: [-1], 'dark-secret': [-2], 'day-job': [-1, -2, -3],
    'distinctive-style': [-1], 'elf-poser': [-1], 'extra-enemy': [-1], 'hung-out-to-dry': [-4], liar: [-2],
    'ugly-and-doesnt-care': [-1], uncouth: [-2], 'astral-impressions': [-2], 'spirit-bane': [-2], codeblock: [-1],
    choker: [-2], 'jack-itch': [-1], scorched: [-1], 'bad-karma': [-5], 'cranial-bomb': [-6], 'cursed-karma': [-6],
    gremlins: [-1, -2, -3, -4], hunted: [-2, -4, -6], 'mysterious-cyberware': [-3], 'police-record': [-6],
  };
  test.each(Object.keys(values))('%s has the book value', (id) => {
    const def = edge(id) ?? flaw(id);
    expect(def).toBeDefined();
    const got = def.costOptions ? def.costOptions.map((o) => o.value) : [def.cost];
    expect(got).toEqual(values[id]);
  });
});

describe('whyCannotAdd', () => {
  test('pairs that exclude each other', () => {
    const ctx = { flaws: [pick(flaw('blind'))], edges: [] };
    expect(whyCannotAdd(flaw('color-blind'), false, '', ctx)).toMatch(/cannot be taken with Blind/);
    expect(whyCannotAdd(flaw('night-blindness'), false, '', ctx)).toMatch(/Blind/);
    expect(whyCannotAdd(flaw('deaf'), false, '', ctx)).toBeNull();
  });
  test('Bonus Attribute Point only once; Exceptional Attribute once per attribute', () => {
    const ctx = { edges: [pick(edge('bonus-attribute-point'), 'Body'), pick(edge('exceptional-attribute'), 'Body')], flaws: [] };
    expect(whyCannotAdd(edge('bonus-attribute-point'), true, 'Strength', ctx)).toMatch(/only be taken once/);
    expect(whyCannotAdd(edge('exceptional-attribute'), true, 'Body', ctx)).toMatch(/already taken/);
    expect(whyCannotAdd(edge('exceptional-attribute'), true, 'Strength', ctx)).toBeNull();
  });
  test('Aptitude and Incompetence not in the same skill', () => {
    const ctx = { edges: [pick(edge('aptitude'), 'Pistols')], flaws: [] };
    expect(whyCannotAdd(flaw('incompetence'), false, 'pistols', ctx)).toMatch(/pistols/i);
    expect(whyCannotAdd(flaw('incompetence'), false, 'Clubs', ctx)).toBeNull();
  });
  test('race and magic requirements', () => {
    expect(whyCannotAdd(edge('human-looking'), true, '', { race: 'Human' })).toMatch(/elves, dwarfs and orks/);
    expect(whyCannotAdd(edge('human-looking'), true, '', { race: 'Elf', isMetaVariant: true })).toMatch(/variants/);
    expect(whyCannotAdd(edge('human-looking'), true, '', { race: 'Elf' })).toBeNull();
    expect(whyCannotAdd(edge('magic-resistance'), true, '', { magicalChoice: 'Full Magician' })).toMatch(/Awakened/);
    expect(whyCannotAdd(edge('focused-concentration'), true, '', { magicalChoice: 'None' })).toMatch(/Awakened/);
    expect(whyCannotAdd(edge('cracker'), true, '', { isOtaku: true })).toMatch(/Otaku/);
  });
  test('at most 5 Edges', () => {
    const edges = ['bravery', 'toughness', 'quick-healer', 'perceptive', 'daredevil'].map((id) => pick(edge(id)));
    expect(whyCannotAdd(edge('blandness'), true, '', { edges, flaws: [] })).toMatch(/at most 5/);
  });
});

describe('edgesFlawsProblems', () => {
  test('reports a requirement broken after a race change', () => {
    const ctx = { race: 'Troll', edges: [pick(edge('human-looking'))], flaws: [] };
    expect(edgesFlawsProblems(ctx)[0]).toMatch(/Human-Looking/);
  });
});
