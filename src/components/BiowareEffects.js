import React from 'react';
import { getBiowareDrawbacks, getBiowareWarnings, effectiveStressLevel, MAX_BIO_INDEX } from '../utils/bioware';

const COLORS = { error: '#a00', warning: '#b26a00', info: '#555' };

// Summary of what a character's bioware is doing to them (Man & Machine pp. 77-79):
// Bio/Essence Index, drawbacks, compatibility problems and implants under Stress.
// Shared by the Cyberware tab and the character sheet.
const BiowareEffects = ({ character, compact = false, showIndex = true }) => {
  const bioware = character?.bioware ?? [];
  if (bioware.length === 0) return null;

  const d = getBiowareDrawbacks(character);
  const warnings = getBiowareWarnings(character);
  const stressed = bioware
    .map((item) => ({ item, level: effectiveStressLevel(item, d.systemOverstress) }))
    .filter((s) => s.level);

  const lines = [];
  if (d.overMax) lines.push({ level: 'error', text: `Bio Index ${d.bioIndex} exceeds the maximum of ${MAX_BIO_INDEX}: the body goes into shock and the character dies.` });
  lines.push({ level: 'info', text: `Lesser Immunity: +${d.diseasePowerBonus} Power to diseases, drugs and toxins resisted.` });
  lines.push({ level: 'info', text: `Longer Healing: +${d.healingTnModifier} to healing test target numbers.` });
  if (d.excessive) {
    lines.push({ level: 'warning', text: `Excessive bioware: Bio Index ${d.bioIndex} ≥ Essence Index ${d.essenceIndex}.` });
    if (d.overflowReduction) lines.push({ level: 'warning', text: `Easier to Die: Physical Overflow reduced by ${d.overflowReduction}.` });
    if (d.resistanceDiceLost) lines.push({ level: 'warning', text: `-${d.resistanceDiceLost} dice on Resistance Tests against diseases, drugs and toxins.` });
    if (d.healingDiceLost) lines.push({ level: 'warning', text: `-${d.healingDiceLost} dice on Healing Tests.` });
  }
  if (d.systemOverstress) lines.push({ level: 'error', text: 'System Overstress: every bioware implant is treated as at Light Stress.' });
  if (stressed.length > 0 && !d.systemOverstress) {
    lines.push({ level: 'warning', text: `Bioware Stress: ${stressed.map((s) => `${s.item.Name} (${s.level})`).join(', ')}.` });
  }

  return (
    <div className="sr-bioware-effects" style={{ fontSize: compact ? '0.75rem' : '0.85rem', margin: '6px 0' }}>
      {showIndex && (
        <div style={{ fontWeight: 700 }}>
          Bio Index {d.bioIndex} / Essence Index {d.essenceIndex}
        </div>
      )}
      {[...lines, ...warnings].map((w, i) => (
        <div key={i} className={`sr-bioware-${w.level}`} style={{ color: COLORS[w.level] }}>{w.text}</div>
      ))}
    </div>
  );
};

export default BiowareEffects;
