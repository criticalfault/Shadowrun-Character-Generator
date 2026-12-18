import React from 'react';
import { Grid } from '@mui/material';
import SRSection from './SRSection';
import { useDice } from '../../dice/DiceContext';
import { effectiveMagic, calcEssence } from '../../utils/essence';

const rollableTr = { cursor: 'pointer', transition: 'background 0.15s' };
const onEnter = (e) => { e.currentTarget.style.background = 'rgba(25,118,210,0.08)'; };
const onLeave = (e) => { e.currentTarget.style.background = ''; };

const AttributesBlock = ({ attributes, raceBonuses = {}, cyberBonuses = {}, magicBonuses = {}, edgeBonuses = {}, bioIndex = 0, Cyberware = [] }) => {
  const dice = useDice();
  // Same Essence rules as the Cyberware tab (cybereyes and cyberears hold .5 Essence of accessories free).
  const CalcEssenceSpent = () => calcEssence(Cyberware).toFixed(2);

  attributes['Reaction'] = (attributes['Quickness'] + attributes['Willpower']) / 2;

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
            {Object.keys(attributes).map((attr) => {
              if (attr === 'Essence') return null;
              if (attr === 'Magic' && attributes[attr] === 0) return null;
              const base  = parseInt(attributes[attr]);
              const race  = parseInt(raceBonuses[attr]  ?? 0);
              const cyber = parseInt(cyberBonuses[attr] ?? 0);
              const magic = parseInt(magicBonuses[attr] ?? 0);
              const edge  = parseInt(edgeBonuses[attr]  ?? 0);
              const sum   = base + race + cyber + magic + edge;
              // Bioware impedes Magic: Magic Rating in play is Magic - Bio Index, rounded down
              const total = attr === 'Magic' ? effectiveMagic(sum, bioIndex) : sum;
              return (
                <tr key={attr} style={rollableTr}
                  onMouseEnter={onEnter} onMouseLeave={onLeave}
                  onClick={() => dice?.openRoll({ label: attr, pool: total, tn: 4 })}
                  title={`Click to roll ${total}d6`}
                >
                  <td className="shadowrun-label">{attr}</td>
                  <td style={{ textAlign: 'center' }}>{base}</td>
                  <td style={{ textAlign: 'center', fontWeight: 700 }}>{total}</td>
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
