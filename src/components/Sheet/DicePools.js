import React, { useEffect, useRef } from 'react';
import { Grid, Button } from '@mui/material';
import { useDice } from '../../dice/DiceContext';
import { dicePools } from '../../utils/initiative';
import SRSection from './SRSection';
import { getEdgeAttributeBonuses } from '../../utils/edgeAttributes';
import { calcBioIndex, effectiveMagic, calcEssence } from '../../utils/essence';


// SR3: pools from utils/initiative.js, tracked in the dice roller so pool dice count down as you
// spend them; Refresh for a new Combat Turn (SR3 p. 43); the Karma Pool when the gamemaster says (SR3 p. 246).
const SR3DicePools = ({ character, drugBonuses = {}, onBurnKarma }) => {
  const dice = useDice();
  const magicalChoice = character.magicalChoice;
  const magicRating = effectiveMagic(character.attributes?.Magic, calcBioIndex(character.bioware), { essence: calcEssence(character.cyberware), edition: 'SR3' });
  const pools = dicePools(character, { drugBonuses, magicalChoice, isOtaku: !!character.isOtaku, effectiveMagicRating: magicRating });
  const key = JSON.stringify(pools);
  const register = dice?.registerPools;
  // The handler changes every render; keep it in a ref so pools only re-register when they change.
  const burnRef = useRef(onBurnKarma);
  burnRef.current = onBurnKarma;
  useEffect(() => {
    register?.(JSON.parse(key), { onBurnKarma: (count) => burnRef.current?.(count) });
  }, [key, register]);
  const tracked = Object.fromEntries((dice?.pools ?? []).map((p) => [p.label, p.remaining]));

  return (
    <Grid size={12}>
      <SRSection keepTogether title="Dice Pools">
        <table className="shadowrun-table" style={{ width: '100%' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left' }}>Pool</th>
              <th style={{ textAlign: 'center' }}>Dice</th>
              <th style={{ textAlign: 'center' }} className="no-print">Left</th>
            </tr>
          </thead>
          <tbody>
            {pools.map((pool) => (
              <tr key={pool.label} title={pool.note}>
                <td className="shadowrun-label">{pool.label}</td>
                <td style={{ textAlign: 'center', fontWeight: 700, width: 48 }}>{pool.value}</td>
                <td style={{ textAlign: 'center', width: 48 }} className="no-print">{tracked[pool.label] ?? pool.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="no-print" style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
          <Button size="small" variant="outlined" onClick={() => dice?.refreshPools('turn')}>New Combat Turn</Button>
          {pools.some((p) => p.refresh === 'scene') && (
            <Button size="small" variant="outlined" title="The gamemaster decides when Karma Pool refreshes: roughly every new scene, often at the start of each game session. Burned Karma doesn't come back (SR3 p. 246)." onClick={() => dice?.refreshPools('scene')}>Refresh Karma Pool</Button>
          )}
        </div>
        <div className="no-print" style={{ fontSize: '0.8em', color: '#666', marginTop: 6 }}>
          Click an attribute or skill to roll; add pool dice in the roll window.
        </div>
      </SRSection>
    </Grid>
  );
};

const DicePools = (props) => (props.edition === 'SR3' ? <SR3DicePools {...props} /> : <LegacyDicePools {...props} />);

// SR2 keeps its old pools until the SR2 pass.
const LegacyDicePools = ({ character, edition, magicalChoice, drugBonuses = {} }) => {
  const cyber = character.cyberAttributeBonuses || {};
  const race  = character.raceBonuses || {};
  const magic = character.magicalAttributeBonuses || {};
  const edge  = getEdgeAttributeBonuses(character);

  const getAttr = (name) =>
    parseInt(character.attributes[name]) +
    parseInt(race[name]  ?? 0) +
    parseInt(cyber[name] ?? 0) +
    parseInt(magic[name] ?? 0) +
    parseInt(edge[name]  ?? 0) +
    parseInt(drugBonuses[name] ?? 0);

  const pools = [];

  // Combat Pool
  const combatPool = Math.floor(
    (getAttr('Quickness') + getAttr('Intelligence') + getAttr('Willpower')) / 2
  ) + (magic.Combat_Pool ?? 0);
  pools.push({ label: 'Combat Pool', value: combatPool });

  // Spell Pool
  if (character.magical && magicalChoice !== 'Physical Adept') {
    let spellPool = 0;
    if (edition === 'SR3') {
      spellPool = Math.floor(
        (effectiveMagic(character.attributes.Magic, calcBioIndex(character.bioware), { essence: calcEssence(character.cyberware), edition }) + getAttr('Intelligence') + getAttr('Willpower')) / 3
      );
    } else {
      character.skills.forEach((skill) => {
        if (skill.name === 'Sorcery') {
          spellPool = skill.selectedConcentrations?.length > 0
            ? Math.max(...skill.selectedConcentrations.map((s) => s.rating))
            : skill.rating;
        }
      });
    }
    pools.push({ label: 'Spell Pool', value: spellPool });
  }

  // Astral Combat Pool
  if (character.magical) {
    const astral = Math.floor(
      (getAttr('Charisma') + getAttr('Intelligence') + getAttr('Willpower')) / 2
    );
    pools.push({ label: 'Astral Combat Pool', value: astral });
  }

  // Hacking Pool
  let hackingPool = 0;
  if (edition === 'SR3') {
    let MPCP = character.decks?.length ? character.decks[0].Persona : 0;
    hackingPool = Math.floor((getAttr('Intelligence') + parseInt(MPCP)) / 3) + (cyber.Hacking_Pool ?? 0);
  } else {
    character.skills.forEach((skill) => {
      if (skill.name === 'Computer') {
        hackingPool = skill.selectedConcentrations?.length > 0
          ? Math.max(...skill.selectedConcentrations.map((s) => s.rating))
          : skill.rating;
      }
    });
  }
  if (hackingPool) pools.push({ label: 'Hacking Pool', value: hackingPool });

  // Task Pool
  if (cyber.Task_Pool) pools.push({ label: 'Task Pool', value: parseInt(cyber.Task_Pool) });

  // Control Pool
  if (cyber.Vehicle_Control_Rig_Level) {
    const reaction = Math.floor((getAttr('Quickness') + getAttr('Intelligence')) / 2);
    const vcrBonus = cyber.Vehicle_Control_Reaction ?? 0;
    pools.push({ label: `Control Pool (VCR ${cyber.Vehicle_Control_Rig_Level})`, value: reaction + vcrBonus });
  }

  // Karma Pool
  if (character.karmaPool > 0) pools.push({ label: 'Karma Pool', value: parseInt(character.karmaPool) });

  return (
    <Grid size={12}>
      <SRSection keepTogether title="Dice Pools">
        <table className="shadowrun-table" style={{ width: '100%' }}>
          <tbody>
            {pools.map((pool) => (
              <tr key={pool.label}>
                <td className="shadowrun-label">{pool.label}</td>
                <td style={{ textAlign: 'center', fontWeight: 700, width: 48 }}>{pool.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </SRSection>
    </Grid>
  );
};

export default DicePools;
