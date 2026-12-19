import React from 'react';
import { Grid } from '@mui/material';
import SRSection from './SRSection';
import { useDice } from '../../dice/DiceContext';
import { effectiveMagic, calcEssence } from '../../utils/essence';
import { reactionExcludedQuickness } from '../../utils/cyberware';

const rollableTr = { cursor: 'pointer', transition: 'background 0.15s' };
const onEnter = (e) => { e.currentTarget.style.background = 'rgba(25,118,210,0.08)'; };
const onLeave = (e) => { e.currentTarget.style.background = ''; };

const AttributesBlock = ({ attributes, raceBonuses = {}, cyberBonuses = {}, magicBonuses = {}, edgeBonuses = {}, bioBonuses = {}, drugBonuses = {}, bioIndex = 0, Cyberware = [], edition = 'SR3' }) => {
  const dice = useDice();
  // Same Essence rules as the Cyberware tab (cybereyes and cyberears hold .5 Essence of accessories free).
  const CalcEssenceSpent = () => calcEssence(Cyberware).toFixed(2);

  const n = (v) => parseInt(v ?? 0, 10) || 0;
  const bonusSum = (attr) => n(raceBonuses[attr]) + n(cyberBonuses[attr]) + n(magicBonuses[attr]) + n(edgeBonuses[attr]);
  const totalOf = (attr) => n(attributes[attr]) + bonusSum(attr) + n(drugBonuses[attr]);
  // Reaction = (Quickness + Intelligence) / 2, round down (SR3 pp. 41, 56), plus any direct Reaction bonus.
  // Muscle replacement / move-by-wire Quickness doesn't count toward it (SR3 p. 301, M&M p. 30).
  // SR3 only for now; SR2 keeps its old display until the SR2 pass
  const isSR3 = edition === 'SR3';
  const legacyReaction = (n(attributes.Quickness) + n(attributes.Willpower)) / 2;
  // Bioware Attribute bonuses are natural (M&M p. 77), so SR3 Base includes them. Totals already do,
  // because cyberBonuses holds cyberware and bioware together.
  const baseOf = (attr) => n(attributes[attr]) + n(bioBonuses[attr]);
  const baseReaction = isSR3 ? Math.floor((baseOf('Quickness') + baseOf('Intelligence')) / 2) + n(bioBonuses.Reaction) : legacyReaction;
  const totalReaction = isSR3
    ? Math.floor((totalOf('Quickness') - reactionExcludedQuickness(Cyberware) + totalOf('Intelligence')) / 2) + bonusSum('Reaction') + n(drugBonuses.Reaction)
    : legacyReaction + bonusSum('Reaction');
  const rows = Object.keys(attributes).filter((a) => a !== 'Reaction');
  rows.push('Reaction');

  return (
    <Grid size={{ xs: 12, md: 6 }}>
      <SRSection keepTogether title="Attributes">
        <table className="shadowrun-table" style={{ width: '100%' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left' }}>Attribute</th>
              <th style={{ textAlign: 'center' }}>Base</th>
              <th style={{ textAlign: 'center' }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((attr) => {
              if (attr === 'Essence') return null;
              if (attr === 'Magic' && !n(attributes[attr])) return null;
              const isReaction = attr === 'Reaction';
              const base  = isReaction ? baseReaction : baseOf(attr);
              const bio   = n(bioBonuses[attr]);
              const sum   = isReaction ? totalReaction : totalOf(attr);
              const drug  = isReaction && !isSR3 ? 0 : isReaction ? totalReaction - Math.floor((totalOf('Quickness') - n(drugBonuses.Quickness) - reactionExcludedQuickness(Cyberware) + totalOf('Intelligence') - n(drugBonuses.Intelligence)) / 2) - bonusSum('Reaction') : n(drugBonuses[attr]);
              // Bioware impedes Magic: Magic Rating in play is Magic - Bio Index, rounded down
              const total = attr === 'Magic' ? effectiveMagic(sum, bioIndex, { essence: calcEssence(Cyberware), edition }) : sum;
              return (
                <tr key={attr} style={rollableTr}
                  onMouseEnter={onEnter} onMouseLeave={onLeave}
                  onClick={() => dice?.openRoll({ label: attr, pool: total, tn: 4 })}
                  title={`Click to roll ${total}d6`}
                >
                  <td className="shadowrun-label">{attr}</td>
                  <td style={{ textAlign: 'center' }} title={bio ? `Includes +${bio} from bioware, which counts as natural (M&M p. 77)` : undefined}>
                    {base}
                    {bio !== 0 && <span style={{ fontSize: '0.75em', marginLeft: 4 }}>({bio > 0 ? '+' : ''}{bio} bio)</span>}
                  </td>
                  <td style={{ textAlign: 'center', fontWeight: 700 }}>
                    {total}
                    {drug !== 0 && <span title="Changed by a drug" style={{ fontSize: '0.75em', fontWeight: 400, marginLeft: 4 }}>({drug > 0 ? '+' : ''}{drug} drug)</span>}
                  </td>
                </tr>
              );
            })}
            <tr>
              <td className="shadowrun-label">Essence</td>
              <td style={{ textAlign: 'center' }}>6</td>
              <td style={{ textAlign: 'center', fontWeight: 700 }}>{CalcEssenceSpent()}</td>
            </tr>
          </tbody>
        </table>
      </SRSection>
    </Grid>
  );
};

export default AttributesBlock;
