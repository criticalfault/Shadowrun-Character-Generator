import {
  sr3SkillCost, sr3SpecializationCost, maxSpecializationRating, sr3AttributeStep, attributeMaximum,
  initiationCost, submersionCost, skillLinkedAttribute,
} from './karma';

describe('SR3 skill costs (SR3 p. 245)', () => {
  it('matches the book examples', () => {
    expect(sr3SkillCost(4, 4, true)).toBe(6);   // Pistols 4 with Quickness 4
    expect(sr3SkillCost(5, 4, true)).toBe(10);  // Pistols 5 with Quickness 4
    expect(sr3SpecializationCost(6, 4)).toBe(6); // Beretta 101T 6 with Quickness 4
    expect(sr3SpecializationCost(6, 6)).toBe(3); // Sneaking 6 with Quickness 6
    expect(sr3SpecializationCost(7, 6)).toBe(7); // Sneaking 7 with Quickness 6
  });
  it('rounds fractions down', () => {
    expect(sr3SkillCost(3, 4, true)).toBe(4);   // 4.5 -> 4
    expect(sr3SkillCost(3, 2, false)).toBe(4);  // 4.5 -> 4 (knowledge, within 2x)
    expect(sr3SkillCost(11, 4, true)).toBe(27); // 27.5 -> 27
  });
  it('knowledge and language skills link to Intelligence', () => {
    expect(skillLinkedAttribute({ type: 'Knowledge' })).toBe('INT');
    expect(skillLinkedAttribute({ type: 'Active', attribute: 'QCK' })).toBe('QCK');
  });
  it('caps specializations at twice the base skill (base 1 may reach 3)', () => {
    expect(maxSpecializationRating(1)).toBe(3);
    expect(maxSpecializationRating(3)).toBe(6);
  });
});

describe('SR3 attribute costs (SR3 p. 244)', () => {
  it('costs 2 x the new rating up to the limit, 3 x above it', () => {
    expect(sr3AttributeStep(5, 6)).toEqual({ next: 6, cost: 12, aboveLimit: false }); // Strength 5 -> 6
    expect(sr3AttributeStep(6, 6)).toEqual({ next: 7, cost: 21, aboveLimit: true });  // elf Strength 6 -> 7
  });
  it('stops at the Attribute Maximum (limit x 1.5, as the table rounds)', () => {
    expect(attributeMaximum(7)).toBe(11);
    expect(attributeMaximum(5)).toBe(8);
    expect(attributeMaximum(11)).toBe(17);
    expect(sr3AttributeStep(9, 6)).toBeNull();
  });
});

describe('initiation and submersion', () => {
  it('follows the MitS p. 64 examples', () => {
    expect(initiationCost(1)).toBe(18);
    expect(initiationCost(1, { ordeal: true })).toBe(15);
    expect(initiationCost(2, { ordeal: true })).toBe(17);
    expect(initiationCost(1, { group: true })).toBe(12);
    expect(initiationCost(1, { group: true, ordeal: true })).toBe(9);
    expect(initiationCost(2, { group: true, ordeal: true })).toBe(10);
  });
  it('submersion grade 3 costs 16 (Matrix p. 143)', () => {
    expect(submersionCost(3)).toBe(16);
  });
});
