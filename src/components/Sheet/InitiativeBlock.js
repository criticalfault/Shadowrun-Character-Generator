import React, { useEffect } from 'react';
import { Grid, Button } from '@mui/material';
import CasinoIcon from '@mui/icons-material/Casino';
import SRSection from './SRSection';
import { useDice } from '../../dice/DiceContext';
import {
  initiativeRows, woundInitiativeModifier, woundTNModifier, woundBoxesIgnored, isRobot, robotInitiative,
} from '../../utils/initiative';
import { drugBonuses as drugEffects } from '../../utils/drugs';
import { applyVehicleMods } from '../VehicleModsModal';

const dronePilot = (drone) => {
  const base = parseFloat(String(drone?.['Pilot/Sensor'] ?? '').split('/')[0]) || 0;
  const applied = applyVehicleMods(drone, drone?.vehicleMods ?? []);
  return applied?.pilotRating ?? base;
};

// Every initiative the character can use (physical, astral, Matrix, rigging), so a player with
// bonuses sees the right total for what they're doing. Wound modifiers apply to all (SR3 pp. 42, 126).
// Robots roll their own (R3 p. 44); other drones act right after the rigger (SR3 p. 157).
const InitiativeBlock = ({ character, drugBonuses = {} }) => {
  const dice = useDice();
  const setWound = dice?.setWound;
  const drugs = drugEffects(character.drugState);
  const ignored = woundBoxesIgnored(character, drugs.painResistance ?? 0);
  const wound = woundInitiativeModifier(character.stunDamage, character.physicalDamage, ignored.boxes);
  const woundTN = woundTNModifier(character.stunDamage, character.physicalDamage, ignored.boxes);
  const ignoredNote = ignored.boxes
    ? `Ignoring ${ignored.boxes} box${ignored.boxes === 1 ? '' : 'es'} per Condition Monitor for ${ignored.source}.`
    : '';
  const rows = initiativeRows(character, {
    drugBonuses, drugInitiativeDice: drugs.initiativeDice ?? 0,
    magicalChoice: character.magicalChoice, isOtaku: !!character.isOtaku,
  });

  // Share the injury target number modifier with the roll window.
  useEffect(() => {
    setWound?.(woundTN > 0 ? { tn: woundTN, note: `From the Condition Monitor (SR3 p. 126). ${ignoredNote}`.trim() } : null);
  }, [setWound, woundTN, ignoredNote]);
  useEffect(() => () => setWound?.(null), [setWound]);

  const drones = character.drones ?? [];
  const robots = drones.filter(isRobot).map((d) => {
    const pilot = dronePilot(d);
    return { drone: d, pilot, ...robotInitiative(d, pilot) };
  });
  const plainDrones = drones.length - robots.length;

  const rollButton = (label, reaction, diceCount, modifier) => (
    <Button
      size="small"
      startIcon={<CasinoIcon fontSize="small" />}
      aria-label={`Roll ${label}`}
      onClick={() => dice?.rollInitiative({ label, reaction, dice: diceCount, modifier })}
    >
      Roll
    </Button>
  );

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
                  {rollButton(r.label, r.reaction, r.dice, wound)}
                </td>
              </tr>
            ))}
            {robots.map(({ drone, pilot, reaction, dice: d }, i) => {
              const label = `Robot: ${drone.name}`;
              return (
                <tr key={`robot-${i}`}
                  title={`Robots act on their own Initiative when under their own control: Reaction = Pilot (${pilot}) x 2, 1D6 + 1 per level of Robotic Reflexes, max 4D6 (Rigger 3 pp. 44, 121). Your wounds don't apply. When you jump in, it acts with you instead.`}>
                  <td className="shadowrun-label">{label}</td>
                  <td style={{ textAlign: 'center', fontWeight: 700, whiteSpace: 'nowrap' }}>{reaction} + {d}D6</td>
                  <td className="no-print" style={{ textAlign: 'right', width: 70 }}>
                    {rollButton(label, reaction, d, 0)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {wound !== 0 && (
          <div style={{ fontSize: '0.8em', color: '#b71c1c', marginTop: 4 }}>
            Includes {wound} for wounds (SR3 p. 126); tests get +{woundTN} TN. {ignoredNote}
          </div>
        )}
        {wound === 0 && ignored.boxes > 0 && (
          <div style={{ fontSize: '0.8em', color: '#666', marginTop: 4 }}>{ignoredNote}</div>
        )}
        {ignored.warning && (
          <div style={{ fontSize: '0.8em', color: '#b71c1c', marginTop: 4 }}>{ignored.warning}</div>
        )}
        {plainDrones > 0 && (
          <div style={{ fontSize: '0.8em', color: '#666', marginTop: 4 }}>
            Your {plainDrones === 1 ? 'drone acts' : `${plainDrones} drones act`} in your Combat Phase, right after you, whether or not you control {plainDrones === 1 ? 'it' : 'them'} directly (SR3 p. 157).
          </div>
        )}
        <div style={{ fontSize: '0.8em', color: '#666', marginTop: 4 }}>
          Hover a row for the rule. Act on your score, then every 10 lower (SR3 p. 102).
        </div>
      </SRSection>
    </Grid>
  );
};

export default InitiativeBlock;
