import React, { useState, useMemo } from 'react';
import {
  Button, Modal, Box, Typography, Chip,
  Accordion, AccordionSummary, AccordionDetails,
  List, ListItem, ListItemText, Divider,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SearchableSelect from './SearchableSelect';
import { edgeAttributeBonus, exceptionalAttributeBonus } from '../utils/edgeAttributes';
import {
  sr3SkillCost, sr3SpecializationCost, maxSpecializationRating, SR3_NEW_SKILL_COST,
  skillLinkedAttribute, SR3_RAISEABLE_ATTRIBUTES, sr3AttributeStep, attributeMaximum, POWER_POINT_KARMA,
} from '../utils/karma';
import { spellPointCost, canLimitCost, magicalPowerLevel } from '../utils/magic';
import { isMagicianAdept } from '../utils/sr3Chargen';

// Pre-import skill and spell lists for both editions
const allSkillsData   = import.meta.glob('../data/*/Skills.json',       { eager: true });
const allActiveSkills = import.meta.glob('../data/*/ActiveSkills.json', { eager: true });
const allSpellsData   = import.meta.glob('../data/*/Spells.json',       { eager: true });

const ATTR_ACRONYM = {
  QCK: 'Quickness', STR: 'Strength', BOD: 'Body',
  WIL: 'Willpower', INT: 'Intelligence', CHA: 'Charisma', RCT: 'Reaction',
};

// SR3 costs live in utils/karma.js (Skill Improvement Cost Table, SR3 p. 245).

const skillKarmaCost = (currentRating, type, edition, attrRating) => {
  const newRating = currentRating + 1;
  const isActive = type === 'Active';
  if (edition === 'SR3') {
    // SR3 p. 245: multiplier x new rating, fractions rounded down.
    return sr3SkillCost(newRating, attrRating, isActive);
  }
  // SR2: flat 1.5 × new rating for active, 0.5 for knowledge/language (TODO: confirm from SR2 book)
  return Math.ceil(newRating * (isActive ? 1.5 : 0.5));
};

// SR2 concentrations — same formula as SR2 active for now
const concentrationKarmaCost = (currentRating) => Math.ceil((currentRating + 1) * 1.5);

// SR2 core p.132 & SR3 core: karma cost = desired Force of the spell
const spellKarmaCost = (force, _edition) => force;

const SPELL_CASTER_TYPES = [
  'Full Magician', 'Shaman', 'Mage', 'Hermetic Mage', 'Aspected Magician',
  'Physical Adept', // physical adepts typically can't learn spells, but kept for safety
];
const canLearnSpells = (magicalChoice) =>
  magicalChoice && magicalChoice !== 'None' && magicalChoice !== 'Adept' &&
  !magicalChoice.toLowerCase().includes('physical adept');

const modalSx = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: 420,
  bgcolor: 'background.paper',
  border: '2px solid #000',
  boxShadow: 24,
  p: 4,
};

const TYPES = ['Active', 'Knowledge', 'Language'];

const RAISEABLE_ATTRS = ['Body', 'Quickness', 'Strength', 'Charisma', 'Willpower', 'Intelligence', 'Reaction'];

const attrKarmaCost = (currentRating) => Math.ceil((currentRating + 1) * 1.5);

export default function KarmaSkillAdvancement({
  skills,
  spells,
  karmaPool,
  karmaPoolBurned,
  onChangeKarmaPoolBurned,
  characterAttributes,
  raceBonuses,
  edges,
  cyberAttributeBonuses,
  magicalAttributeBonuses,
  magicalChoice,
  magicRating: characterMagic,
  powers,
  allowedBooks,
  Edition,
  karmaAvailable,
  step,
  onUpdateSkills,
  onUpdateAttributes,
  onChangeSpells,
  onSpendKarma,
  onChangeLog,
  Log,
  purchasedPowerPoints,
  onChangePurchasedPowerPoints,
}) {
  // Magician adepts cast with a Magic Attribute equal to their Magical Power (MitS p. 22).
  const magicRating = isMagicianAdept(magicalChoice) ? magicalPowerLevel(powers) : characterMagic;
  const [confirm, setConfirm]         = useState(null);
  const [attrConfirm, setAttrConfirm] = useState(null);
  const [newSkillModal, setNewSkillModal] = useState(false);
  const [newSkillIndex, setNewSkillIndex] = useState(0);
  const [newSkillData, setNewSkillData]   = useState(null);
  const [newSpellModal, setNewSpellModal] = useState(false);
  const [newSpellIndex, setNewSpellIndex] = useState(0);
  const [newSpellData, setNewSpellData]   = useState(null);
  const [spellForce, setSpellForce]       = useState(1);
  const [spellFetish, setSpellFetish]     = useState(false);
  const [spellExclusive, setSpellExclusive] = useState(false);
  const [spellLimitOn, setSpellLimitOn]   = useState('drain');
  const [customType, setCustomType]       = useState('Quickening');
  const [customNote, setCustomNote]       = useState('');
  const [customAmount, setCustomAmount]   = useState(1);
  const [customConfirm, setCustomConfirm] = useState(false);

  // ── Skill data for "add new skill" ──────────────────────────────────
  const rawSkills = Edition === 'SR3'
    ? allActiveSkills[`../data/SR3/ActiveSkills.json`]?.default
    : allSkillsData[`../data/SR2/Skills.json`]?.default;

  // useMemo must be called before any early return (Rules of Hooks)
  const flatSkillList = useMemo(() => {
    if (!rawSkills) return [];
    // SR3: object keyed by category, each value is an array of skill objects
    // SR2: object keyed by skill name, each value is a skill object
    const values = Object.values(rawSkills);
    if (Array.isArray(values[0])) {
      return values.flat(); // SR3
    }
    return values; // SR2
  }, [rawSkills, Edition]);

  if (step !== 'finalized') return null;

  const getAttrRating = (acronym) => {
    if (!acronym || !characterAttributes) return null;
    const name = ATTR_ACRONYM[acronym] ?? acronym;
    return (parseInt(characterAttributes[name]) || 0) +
           (parseInt(raceBonuses?.[name]) || 0) +
           edgeAttributeBonus({ edges }, name);
  };

  // Linked natural Attribute; Knowledge/Language skills use Intelligence (SR3 p. 59).
  const skillAttr = (skill) => getAttrRating(Edition === 'SR3' ? skillLinkedAttribute(skill) : skill.attribute);
  // SR3 specializations have their own cost column and can't pass 2 x the base skill (SR3 p. 245).
  const specCost = (skill, conc) => Edition === 'SR3'
    ? sr3SpecializationCost(conc.rating + 1, skillAttr(skill))
    : concentrationKarmaCost(conc.rating);
  const specAtCap = (skill, conc) => Edition === 'SR3' && conc.rating + 1 > maxSpecializationRating(skill.rating);

  // SR3 attributes (p. 244): cost from the natural rating (base + racial + Bonus Attribute Point).
  const racialLimitOf = (attr) => 6 + (parseInt(raceBonuses?.[attr]) || 0) + exceptionalAttributeBonus({ edges }, attr);
  const naturalOf = (attr) => (parseInt(characterAttributes?.[attr]) || 0) + (parseInt(raceBonuses?.[attr]) || 0) + edgeAttributeBonus({ edges }, attr);

  const existingSkillNames = new Set(skills.map((s) => s.name));
  const availableNewSkills = flatSkillList.filter(
    (s) => s && s.name && !existingSkillNames.has(s.name)
  );

  // SR3 p. 245: a new skill costs 1 Good Karma, whatever its type. SR2 keeps its old cost.
  const newSkillCost = Edition === 'SR3' ? SR3_NEW_SKILL_COST : 2;

  // ── Spell data ──────────────────────────────────────────────────────
  const rawSpells = allSpellsData[`../data/${Edition}/Spells.json`]?.default ?? [];
  const existingSpellNames = new Set((spells ?? []).map((s) => s.Name?.trim()));
  const availableNewSpells = rawSpells.filter(
    (s) => s && s.Name && !existingSpellNames.has(s.Name.trim())
  );
  // SR3 p. 179: Good Karma equal to the Force; a fetish (-1) or exclusive (-2) limit can lower the
  // Karma cost instead of the Drain Force (p. 180).
  const sr3SpellDraft = { Rating: spellForce, Fetish: spellFetish, Exclusive: spellExclusive, LimitOn: spellLimitOn };
  const limitCostAllowed = canLimitCost(spellForce, sr3SpellDraft);
  const spellCost = Edition === 'SR3'
    ? spellPointCost({ ...sr3SpellDraft, LimitOn: limitCostAllowed ? spellLimitOn : 'drain' })
    : spellKarmaCost(spellForce, Edition);

  // ── Skill advancement confirm ────────────────────────────────────────
  const openConfirm = (skillIndex, concentrationIndex = null) => {
    const skill = skills[skillIndex];
    if (!skill) return;
    if (concentrationIndex !== null) {
      const conc = skill.selectedConcentrations[concentrationIndex];
      setConfirm({ skillIndex, concentrationIndex, label: `${skill.name} / ${conc.name}`, currentRating: conc.rating, cost: specCost(skill, conc) });
    } else {
      setConfirm({ skillIndex, concentrationIndex: null, label: skill.name, currentRating: skill.rating, cost: skillKarmaCost(skill.rating, skill.type, Edition, skillAttr(skill)) });
    }
  };

  const doAdvance = () => {
    if (!confirm) return;
    const { skillIndex, concentrationIndex, label, currentRating, cost } = confirm;
    const updatedSkills = skills.map((s, si) => {
      if (si !== skillIndex) return s;
      if (concentrationIndex !== null) {
        return { ...s, selectedConcentrations: s.selectedConcentrations.map((c, ci) => ci === concentrationIndex ? { ...c, rating: c.rating + 1 } : c) };
      }
      return { ...s, rating: s.rating + 1 };
    });
    onUpdateSkills(updatedSkills);
    onSpendKarma(cost);
    onChangeLog([...Log, { Type: 'IncreaseSkill', Date: Date.now(), Amount: -cost, Notes: `Increased ${label} from ${currentRating} to ${currentRating + 1} for ${cost} Karma.` }]);
    setConfirm(null);
  };

  // ── Attribute advancement ────────────────────────────────────────────
  const openAttrConfirm = (attr) => {
    const current = parseInt(characterAttributes?.[attr]) || 0;
    const sr3Step = Edition === 'SR3' ? sr3AttributeStep(naturalOf(attr), racialLimitOf(attr)) : null;
    if (Edition === 'SR3' && !sr3Step) return;
    const cost = sr3Step ? sr3Step.cost : attrKarmaCost(current);
    const racialMax = 6 + (parseInt(raceBonuses?.[attr]) || 0) + exceptionalAttributeBonus({ edges }, attr);
    const cyberBonus = parseInt(cyberAttributeBonuses?.[attr]) || 0;
    const magicBonus = parseInt(magicalAttributeBonuses?.[attr]) || 0;
    setAttrConfirm({ attr, current, cost, racialMax, cyberBonus, magicBonus, natural: Edition === 'SR3' ? naturalOf(attr) : current, aboveLimit: !!sr3Step?.aboveLimit });
  };

  const doAdvanceAttr = () => {
    if (!attrConfirm) return;
    const { attr, current, cost } = attrConfirm;
    const updated = { ...characterAttributes, [attr]: current + 1 };
    onUpdateAttributes?.(updated);
    onSpendKarma(cost);
    const from = attrConfirm.natural ?? current;
    onChangeLog([...Log, { Type: 'IncreaseAttribute', Date: Date.now(), Amount: -cost, Notes: `Raised ${attr} from ${from} to ${from + 1} for ${cost} Karma.` }]);
    setAttrConfirm(null);
  };

  // ── New skill ────────────────────────────────────────────────────────
  const doAddNewSkill = () => {
    if (!newSkillData) return;
    const skill = {
      name: newSkillData.name,
      rating: 1,
      totalCost: newSkillCost,
      type: 'Active',
      attribute: newSkillData.attribute ?? null,
      selectedConcentrations: [],
    };
    onUpdateSkills([...skills, skill]);
    onSpendKarma(newSkillCost);
    onChangeLog([...Log, { Type: 'NewSkill', Date: Date.now(), Amount: -newSkillCost, Notes: `Learned new skill: ${newSkillData.name} (Rating 1) for ${newSkillCost} Karma.` }]);
    setNewSkillModal(false);
    setNewSkillData(null);
    setNewSkillIndex(0);
  };

  // ── New spell ────────────────────────────────────────────────────────
  const doLearnSpell = () => {
    if (!newSpellData) return;
    const spell = Edition === 'SR3'
      ? { ...newSpellData, Rating: spellForce, Fetish: spellFetish, Exclusive: spellExclusive,
          LimitOn: (spellFetish || spellExclusive) && limitCostAllowed ? spellLimitOn : 'drain' }
      : { ...newSpellData, Rating: magicRating ?? 1, Fetish: false, Exclusive: false };
    onChangeSpells([...(spells ?? []), spell]);
    onSpendKarma(spellCost);
    onChangeLog([...Log, { Type: 'LearnSpell', Date: Date.now(), Amount: -spellCost, Notes: `Learned spell: ${newSpellData.Name?.trim()} at Force ${spellForce} for ${spellCost} Karma.` }]);
    setNewSpellModal(false);
    setNewSpellData(null);
    setNewSpellIndex(0);
  };

  // ── Custom karma spend ───────────────────────────────────────────────
  const CUSTOM_TYPES = {
    Quickening: {
      label: 'Quickening (MitS)',
      hint: 'Cost = spell Force to quicken; optionally spend up to 2× Force total to raise dispel resistance. Note which spell and Force.',
    },
    Anchoring: {
      label: 'Anchoring (MitS)',
      hint: 'Cost = Force of the anchoring focus being enchanted. Note focus type and Force.',
    },
    Other: {
      label: 'Other / Custom',
      hint: 'Free-form karma spend. Describe what it was in the note.',
    },
  };

  const doCustomSpend = () => {
    if (customAmount < 1 || !customNote.trim()) return;
    onSpendKarma(customAmount);
    onChangeLog([...Log, {
      Type: customType,
      Date: Date.now(),
      Amount: -customAmount,
      Notes: `${CUSTOM_TYPES[customType]?.label ?? customType}: ${customNote.trim()} (${customAmount} Karma)`,
    }]);
    setCustomConfirm(false);
    setCustomNote('');
    setCustomAmount(1);
  };

  // Group existing skills by type
  const grouped = TYPES.reduce((acc, t) => {
    acc[t] = skills.map((s, i) => ({ ...s, _index: i })).filter((s) => s.type === t);
    return acc;
  }, {});

  const showSpells = canLearnSpells(magicalChoice);

  return (
    <Box sx={{ mt: 3 }}>
      <Typography variant="h5" sx={{ mb: 1 }}>Karma Advancement</Typography>
      <Chip
        label={`Karma available: ${karmaAvailable}`}
        color={karmaAvailable > 0 ? 'success' : 'error'}
        size="small"
        sx={{ mb: 2 }}
      />

      {/* ── Karma Pool tracker ── */}
      <Divider sx={{ my: 2 }} />
      <Typography variant="h6" sx={{ mb: 0.5 }}>Karma Pool</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        Track permanently spent pool points (buying successes, p.191). Pool refreshes each scene except permanently burned points.
      </Typography>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
        <Typography>
          Effective pool: <strong>{(karmaPool ?? 0) - (karmaPoolBurned ?? 0)}</strong> / {karmaPool ?? 0}
        </Typography>
        <Button
          size="small"
          variant="outlined"
          disabled={(karmaPoolBurned ?? 0) >= (karmaPool ?? 0)}
          onClick={() => onChangeKarmaPoolBurned((karmaPoolBurned ?? 0) + 1)}
        >
          Burn 1 (−1 permanent)
        </Button>
        <Button
          size="small"
          variant="outlined"
          disabled={(karmaPoolBurned ?? 0) <= 0}
          onClick={() => onChangeKarmaPoolBurned((karmaPoolBurned ?? 0) - 1)}
        >
          Undo
        </Button>
      </Box>
      <Divider sx={{ my: 2 }} />

      {/* ── Raise Attributes ── */}
      <Divider sx={{ my: 2 }} />
      <Typography variant="h6" sx={{ mb: 1 }}>Raise Attributes</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        {Edition === 'SR3'
          ? 'Cost: 2 × the new natural rating up to the Racial Modified Limit, 3 × above it, up to the Attribute Maximum (limit × 1.5). Reaction, Essence and Magic can\'t be raised with Karma; Reaction rises with Quickness and Intelligence (SR3 p. 244).'
          : 'Cost: ceil(new rating × 1.5) karma. Racial max = 6 + racial bonus (+1 with Exceptional Attribute). Cyberware bonuses are not counted toward the base rating.'}
      </Typography>
      <List dense disablePadding>
        {(Edition === 'SR3' ? SR3_RAISEABLE_ATTRIBUTES : RAISEABLE_ATTRS).map((attr) => {
          const sr3 = Edition === 'SR3';
          const base = sr3 ? naturalOf(attr) : parseInt(characterAttributes?.[attr]) || 0;
          const racialMax = racialLimitOf(attr);
          const step = sr3 ? sr3AttributeStep(base, racialMax) : null;
          const cost = sr3 ? step?.cost ?? 0 : attrKarmaCost(base);
          const atCap = sr3 ? !step : base >= racialMax;
          return (
            <ListItem key={attr} secondaryAction={
              <Button
                size="small"
                variant="outlined"
                disabled={karmaAvailable < cost || atCap}
                onClick={() => openAttrConfirm(attr)}
              >
                {atCap ? 'At max' : `+1 (${cost} karma)`}
              </Button>
            }>
              <ListItemText
                primary={attr}
                secondary={sr3
                  ? `${base} (limit ${racialMax}, maximum ${attributeMaximum(racialMax)})${step?.aboveLimit ? ' — above the limit: 3 × rating' : ''}`
                  : `${base} / ${racialMax}`}
              />
            </ListItem>
          );
        })}
      </List>

      {/* ── Existing skills ── */}
      <Typography variant="h6" sx={{ mt: 2, mb: 1 }}>Improve Skills</Typography>
      {TYPES.map((type) => {
        const group = grouped[type];
        if (!group || group.length === 0) return null;
        return (
          <Accordion key={type} defaultExpanded={type === 'Active'}>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography fontWeight={600}>{type} Skills</Typography>
            </AccordionSummary>
            <AccordionDetails sx={{ pt: 0 }}>
              <List dense disablePadding>
                {group.map((skill) => {
                  const cost = skillKarmaCost(skill.rating, skill.type, Edition, skillAttr(skill));
                  return (
                    <React.Fragment key={skill._index}>
                      <ListItem secondaryAction={
                        <Button size="small" variant="outlined" disabled={karmaAvailable < cost} onClick={() => openConfirm(skill._index)}>
                          +1 ({cost} karma)
                        </Button>
                      }>
                        <ListItemText primary={skill.name} secondary={`Rating ${skill.rating}`} />
                      </ListItem>
                      {skill.selectedConcentrations?.map((conc, ci) => {
                        const cc = specCost(skill, conc);
                        const capped = specAtCap(skill, conc);
                        return (
                          <ListItem key={ci} sx={{ pl: 4 }} secondaryAction={
                            <Button size="small" variant="outlined" disabled={capped || karmaAvailable < cc} onClick={() => openConfirm(skill._index, ci)}
                              title={capped ? 'Raise the base skill first: a specialization can\'t pass 2 × the base skill (SR3 p. 245)' : undefined}>
                              {capped ? 'Raise base skill first' : `+1 (${cc} karma)`}
                            </Button>
                          }>
                            <ListItemText primary={`↳ ${conc.name}`} secondary={`Rating ${conc.rating}`} primaryTypographyProps={{ fontSize: '0.85rem' }} />
                          </ListItem>
                        );
                      })}
                    </React.Fragment>
                  );
                })}
              </List>
            </AccordionDetails>
          </Accordion>
        );
      })}

      {/* ── Buy new skill ── */}
      <Divider sx={{ my: 2 }} />
      <Typography variant="h6" sx={{ mb: 1 }}>Learn New Skill</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        Cost: {newSkillCost} Karma (Rating 1)
      </Typography>
      <Button
        variant="outlined"
        disabled={karmaAvailable < newSkillCost || availableNewSkills.length === 0}
        onClick={() => setNewSkillModal(true)}
      >
        Learn New Skill…
      </Button>

      {/* ── Learn spell ── */}
      {showSpells && (
        <>
          <Divider sx={{ my: 2 }} />
          <Typography variant="h6" sx={{ mb: 1 }}>Learn New Spell</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            {Edition === 'SR3'
              ? 'Cost: Good Karma equal to the Force, less any limit applied to the cost (SR3 pp. 179–180).'
              : 'Cost: Force karma (SR2 p.132)'}
          </Typography>
          <Button
            variant="outlined"
            disabled={karmaAvailable < spellCost || availableNewSpells.length === 0}
            onClick={() => setNewSpellModal(true)}
          >
            Learn New Spell…
          </Button>
        </>
      )}

      {/* ── Skill advance confirm ── */}
      <Modal open={!!confirm} onClose={() => setConfirm(null)}>
        <Box sx={modalSx}>
          {confirm && <>
            <Typography variant="h6" sx={{ mb: 1 }}>Advance Skill</Typography>
            <Typography>Increase <strong>{confirm.label}</strong> from <strong>{confirm.currentRating}</strong> to <strong>{confirm.currentRating + 1}</strong>?</Typography>
            <Typography sx={{ mt: 1, mb: 2 }}>Cost: <strong>{confirm.cost} Karma</strong></Typography>
            <Button variant="contained" disabled={karmaAvailable < confirm.cost} onClick={doAdvance} sx={{ mr: 1 }}>Confirm</Button>
            <Button onClick={() => setConfirm(null)}>Cancel</Button>
          </>}
        </Box>
      </Modal>

      {/* ── New skill modal ── */}
      <Modal open={newSkillModal} onClose={() => setNewSkillModal(false)}>
        <Box sx={modalSx}>
          <Typography variant="h6" sx={{ mb: 2 }}>Learn New Skill</Typography>
          <SearchableSelect
            items={availableNewSkills}
            value={newSkillIndex}
            onChange={(e) => { setNewSkillIndex(e.target.value); setNewSkillData(availableNewSkills[e.target.value]); }}
            label="Select Skill"
            getLabel={(s) => s.name}
          />
          <Typography sx={{ mt: 2, mb: 2 }}>
            Cost: <strong>{newSkillCost} Karma</strong>
          </Typography>
          <Button variant="contained" disabled={!newSkillData || karmaAvailable < newSkillCost} onClick={doAddNewSkill} sx={{ mr: 1 }}>
            Learn Skill
          </Button>
          <Button onClick={() => setNewSkillModal(false)}>Cancel</Button>
        </Box>
      </Modal>

      {/* ── New spell modal ── */}
      <Modal open={newSpellModal} onClose={() => setNewSpellModal(false)}>
        <Box sx={modalSx}>
          <Typography variant="h6" sx={{ mb: 2 }}>Learn New Spell</Typography>
          <SearchableSelect
            items={availableNewSpells}
            value={newSpellIndex}
            onChange={(e) => { setNewSpellIndex(e.target.value); setNewSpellData(availableNewSpells[e.target.value]); }}
            label="Select Spell"
            getLabel={(s) => s.Name?.trim()}
          />
          {newSpellData && (
            <Box sx={{ mt: 1, mb: 1, fontSize: '0.85rem', color: '#555' }}>
              <div>Type: {newSpellData.Type} | Class: {newSpellData.Class} | Duration: {newSpellData.Duration}</div>
              <div>Drain: {newSpellData.Drain}</div>
            </Box>
          )}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 2, mb: 1 }}>
            <Typography>Force:</Typography>
            <input
              type="number"
              min={1}
              max={Edition === 'SR3' ? undefined : magicRating ?? 12}
              value={spellForce}
              onChange={(e) => setSpellForce(Math.max(1, parseInt(e.target.value) || 1))}
              style={{ width: 56, padding: '4px 6px' }}
              aria-label="Spell Force"
            />
            <Typography variant="body2" color="text.secondary">
              {Edition === 'SR3'
                ? `Magic ${magicRating ?? '?'}; a higher Force is allowed, but Drain is Physical when Force exceeds Magic (SR3 p. 180)`
                : `(max Magic ${magicRating ?? '?'})`}
            </Typography>
          </Box>
          {Edition === 'SR3' && (
            <Box sx={{ mb: 1, fontSize: '0.9rem' }}>
              <label style={{ marginRight: 12 }}>
                <input type="checkbox" checked={spellFetish} onChange={(e) => setSpellFetish(e.target.checked)} /> Fetish (−1)
              </label>
              <label style={{ marginRight: 12 }}>
                <input type="checkbox" checked={spellExclusive} onChange={(e) => setSpellExclusive(e.target.checked)} /> Exclusive (−2)
              </label>
              {(spellFetish || spellExclusive) && (
                <div style={{ marginTop: 4 }}>
                  Limit lowers:{' '}
                  <label style={{ marginRight: 8 }}>
                    <input type="radio" name="limitOn" checked={spellLimitOn === 'drain'} onChange={() => setSpellLimitOn('drain')} /> Drain Force
                  </label>
                  <label>
                    <input type="radio" name="limitOn" checked={spellLimitOn === 'cost'} disabled={!limitCostAllowed} onChange={() => setSpellLimitOn('cost')} /> Karma cost
                  </label>
                </div>
              )}
            </Box>
          )}
          <Typography sx={{ mb: 2 }}>
            Cost: <strong>{spellCost} Karma</strong>
          </Typography>
          <Button variant="contained" disabled={!newSpellData || karmaAvailable < spellCost} onClick={doLearnSpell} sx={{ mr: 1 }}>
            Learn Spell
          </Button>
          <Button onClick={() => setNewSpellModal(false)}>Cancel</Button>
        </Box>
      </Modal>

      {/* ── SR3 Adept: Buy Power Points ── */}
      {Edition === 'SR3' && isMagicianAdept(magicalChoice) && (
        <>
          <Divider sx={{ my: 2 }} />
          <Typography variant="h6" sx={{ mb: 0.5 }}>Adept Power Points</Typography>
          <Typography variant="body2" color="text.secondary">
            Magician adepts can't buy Power Points with Karma. They can take one at each initiation instead of a metamagic (MitS p. 24).
          </Typography>
        </>
      )}
      {Edition === 'SR3' && magicalChoice && !isMagicianAdept(magicalChoice) && magicalChoice.toLowerCase().includes('adept') && (
        <>
          <Divider sx={{ my: 2 }} />
          <Typography variant="h6" sx={{ mb: 0.5 }}>Adept Power Points</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Purchase additional Power Points at {POWER_POINT_KARMA} Good Karma each (SR3 p. 168).
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography>Purchased via karma: <strong>{purchasedPowerPoints ?? 0}</strong></Typography>
            <Button
              variant="outlined"
              size="small"
              disabled={karmaAvailable < POWER_POINT_KARMA}
              onClick={() => {
                const next = (purchasedPowerPoints ?? 0) + 1;
                onChangePurchasedPowerPoints?.(next);
                onSpendKarma?.(POWER_POINT_KARMA);
                onChangeLog?.([...(Log ?? []), { Type: 'PowerPoint', Date: Date.now(), Amount: -POWER_POINT_KARMA, Notes: `Purchased Power Point #${next} for ${POWER_POINT_KARMA} Karma.` }]);
              }}
            >
              Buy Power Point (20 karma)
            </Button>
            {(purchasedPowerPoints ?? 0) > 0 && (
              <Button
                variant="text"
                size="small"
                color="warning"
                onClick={() => {
                  const next = (purchasedPowerPoints ?? 0) - 1;
                  onChangePurchasedPowerPoints?.(next);
                  onSpendKarma?.(-20);
                }}
              >
                Undo Last
              </Button>
            )}
          </Box>
        </>
      )}

      {/* ── Custom / one-off karma spend ── */}
      <Divider sx={{ my: 2 }} />
      <Typography variant="h6" sx={{ mb: 0.5 }}>Other Karma Spends</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        For metamagic uses, ritual costs, and other one-off karma expenses.
      </Typography>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, maxWidth: 480 }}>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          {Object.entries(CUSTOM_TYPES).map(([key, { label }]) => (
            <Button
              key={key}
              size="small"
              variant={customType === key ? 'contained' : 'outlined'}
              onClick={() => setCustomType(key)}
            >
              {label}
            </Button>
          ))}
        </Box>

        <Typography variant="caption" color="text.secondary">
          {CUSTOM_TYPES[customType]?.hint}
        </Typography>

        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <input
            type="text"
            placeholder="Note (e.g. Fireball Force 6)"
            value={customNote}
            onChange={(e) => setCustomNote(e.target.value)}
            style={{ flex: 1, padding: '6px 8px', fontSize: '0.9rem' }}
          />
          <input
            type="number"
            min={1}
            value={customAmount}
            onChange={(e) => setCustomAmount(Math.max(1, parseInt(e.target.value) || 1))}
            style={{ width: 60, padding: '6px 8px', fontSize: '0.9rem' }}
          />
          <Typography variant="body2">karma</Typography>
        </Box>

        <Button
          variant="outlined"
          disabled={!customNote.trim() || customAmount < 1 || karmaAvailable < customAmount}
          onClick={() => setCustomConfirm(true)}
          sx={{ alignSelf: 'flex-start' }}
        >
          Spend {customAmount} Karma
        </Button>
      </Box>

      {/* ── Attribute advance confirm ── */}
      <Modal open={!!attrConfirm} onClose={() => setAttrConfirm(null)}>
        <Box sx={modalSx}>
          {attrConfirm && <>
            <Typography variant="h6" sx={{ mb: 1 }}>Raise Attribute</Typography>
            <Typography>Increase <strong>{attrConfirm.attr}</strong> from <strong>{attrConfirm.natural}</strong> to <strong>{attrConfirm.natural + 1}</strong>?</Typography>
            {attrConfirm.aboveLimit && (
              <Typography variant="body2" color="warning.main" sx={{ mt: 0.5 }}>
                This goes above the Racial Modified Limit, so it costs 3 × the new rating. The book advises this should be rare (SR3 p. 244).
              </Typography>
            )}
            {(attrConfirm.cyberBonus > 0 || attrConfirm.magicBonus > 0) && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Note: cyber/magic bonuses (+{attrConfirm.cyberBonus + attrConfirm.magicBonus}) are on top of this base rating.
              </Typography>
            )}
            <Typography sx={{ mt: 1, mb: 2 }}>Cost: <strong>{attrConfirm.cost} Karma</strong></Typography>
            <Button variant="contained" disabled={karmaAvailable < attrConfirm.cost} onClick={doAdvanceAttr} sx={{ mr: 1 }}>Confirm</Button>
            <Button onClick={() => setAttrConfirm(null)}>Cancel</Button>
          </>}
        </Box>
      </Modal>

      {/* Custom spend confirm */}
      <Modal open={customConfirm} onClose={() => setCustomConfirm(false)}>
        <Box sx={modalSx}>
          <Typography variant="h6" sx={{ mb: 1 }}>Confirm Karma Spend</Typography>
          <Typography><strong>{CUSTOM_TYPES[customType]?.label ?? customType}</strong></Typography>
          <Typography sx={{ mt: 0.5 }}>{customNote}</Typography>
          <Typography sx={{ mt: 1, mb: 2 }}>Cost: <strong>{customAmount} Karma</strong></Typography>
          <Button variant="contained" onClick={doCustomSpend} sx={{ mr: 1 }}>Confirm</Button>
          <Button onClick={() => setCustomConfirm(false)}>Cancel</Button>
        </Box>
      </Modal>
    </Box>
  );
}
