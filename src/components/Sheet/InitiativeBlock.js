import React from 'react';
import { Grid, Button } from '@mui/material';
import CasinoIcon from '@mui/icons-material/Casino';
import SRSection from './SRSection';
import { useDice } from '../../dice/DiceContext';
import { initiativeRows, woundInitiativeModifier } from '../../utils/initiative';
import { drugBonuses as drugEffects } from '../../utils/drugs';

// Every initiative the character can use (physical, astral, Matrix, rigging), so a player with
// bonuses sees the right total for what they're doing. Wound modifiers apply to all (SR3 pp. 42-44, 126).
const InitiativeBlock = ({ character, drugBonuses = {} }) => {
  const dice = useDice();
  const drugs = drugEffects(character.drugState);
  const painPower = (character.powers ?? []).find((p) => /pain resistance/i.test(String(p?.Name ?? '')));
  const pain = Math.max(drugs.painResistance ?? 0, parseInt(painPower?.Rating ?? 0, 10) || 0);
  const wound = woundInitiativeModifier(character.stunDamage, character.physicalDamage, pain);
  const rows = initiativeRows(character, {
    drugBonuses, drugInitiativeDice: drugs.initiativeDice ?? 0,
    magicalChoice: character.magicalChoice, isOtaku: !!character.isOtaku,
  });

  return (
    <Grid size={12}>
      <SRSection keepTogether title="Initiative">
        <table className="shadowrun-table" style={{ width: '100%' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left' }}>Situation</th>
              <th style={{ textAlign: 'center' }}>Initiative</th>
              <th className="no-print" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} title={r.note}>
                <td className="shadowrun-label">{r.label}</td>
                <td style={{ textAlign: 'center', fontWeight: 700, whiteSpace: 'nowrap' }}>
                  {r.reaction + wound} + {r.dice}D6
                </td>
                <td className="no-print" style={{ textAlign: 'right', width: 70 }}>
                  <Button
                    size="small"
                    startIcon={<CasinoIcon fontSize="small" />}
                    aria-label={`Roll ${r.label}`}
                    onClick={() => dice?.rollInitiative({ label: r.label, reaction: r.reaction, dice: r.dice, modifier: wound })}
                  >
                    Roll
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {wound !== 0 && (
          <div style={{ fontSize: '0.8em', color: '#b71c1c', marginTop: 4 }}>
            Includes {wound} for wounds (SR3 p. 126){pain ? `, after ignoring ${pain} box${pain === 1 ? '' : 'es'} for pain resistance` : ''}.
          </div>
        )}
        <div style={{ fontSize: '0.8em', color: '#666', marginTop: 4 }}>
          Hover a row for the rule. Act on your score, then every 10 lower (SR3 p. 100).
        </div>
      </SRSection>
    </Grid>
  );
};

export default InitiativeBlock;
