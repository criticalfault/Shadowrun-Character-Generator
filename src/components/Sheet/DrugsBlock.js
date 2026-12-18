import React, { useState } from 'react';
import { Grid, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper } from '@mui/material';
import SRSection from './SRSection';
import { tablePaperSx } from './sheetTheme';
import { DRUG_EFFECTS } from '../../data/SR3/DrugEffects';
import {
  drugKey, drugRecord, currentAddiction, currentTolerance, takeDose, finishDose, endCrash,
  setAddicted, setTolerant, drugBonuses,
} from '../../utils/drugs';

const btn = { fontSize: '0.75em', marginRight: 4, cursor: 'pointer' };
const STATUS = { clean: 'Clean', high: 'High', crashing: 'Crashing' };

// Drugs the character owns (gear) or has a history with (drugState), with use / finish / crash controls.
const DrugsBlock = ({ gear = [], drugState = {}, race, onChangeDrugState }) => {
  const [messages, setMessages] = useState({});

  const owned = {};
  (gear ?? []).forEach((g) => {
    if (g?.Type !== 'Drugs') return;
    const key = drugKey(g.Name);
    if (!key) return;
    owned[key] = (owned[key] ?? 0) + (parseInt(g.Amount, 10) || 0);
  });
  const keys = [...new Set([...Object.keys(owned), ...Object.keys(drugState ?? {}).filter((k) => DRUG_EFFECTS[k])])].sort();
  if (!keys.length) return null;

  const isDwarf = String(race ?? '').toLowerCase() === 'dwarf';
  const save = (next, key, msgs) => {
    onChangeDrugState?.(next);
    if (msgs) setMessages((m) => ({ ...m, [key]: msgs }));
  };

  return (
    <Grid size={12}>
      <SRSection title="Drugs">
        {(() => {
          const { initiativeDice, painResistance, active } = drugBonuses(drugState);
          if (!active.length) return null;
          const parts = [];
          if (initiativeDice) parts.push(`Initiative +${initiativeDice}D6`);
          if (painResistance) parts.push(`pain resistance ${painResistance} (ignore ${painResistance} boxes for wound modifiers, SR3 p. 170)`);
          const names = active.map((a) => `${a.key} (${a.status === 'high' ? 'high' : 'crashing'})`).join(', ');
          return (
            <div style={{ fontSize: '0.85em', margin: '0 0 6px' }}>
              <strong>Active:</strong> {names}{parts.length ? ` — ${parts.join('; ')}` : ''}. Attribute changes are shown in Attributes and Dice Pools.
            </div>
          );
        })()}
        <TableContainer component={Paper} sx={tablePaperSx}>
          <Table size="small" className="shadowrun-table" aria-label="Drugs">
            <TableHead>
              <TableRow>
                <TableCell>Drug</TableCell>
                <TableCell align="center">Doses left</TableCell>
                <TableCell align="center">Status</TableCell>
                <TableCell align="center">Addiction</TableCell>
                <TableCell align="center">Tolerance</TableCell>
                <TableCell align="center">Taken</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {keys.map((key) => {
                const def = DRUG_EFFECTS[key];
                const rec = drugRecord(drugState, key);
                const left = Math.max((owned[key] ?? 0) - (rec.consumed ?? 0), 0);
                const addText = ['M', 'P']
                  .filter((t) => def.addiction[t] !== undefined)
                  .map((t) => `${currentAddiction(def, rec, t)}${t}${rec.addicted[t] ? ' (addicted)' : ''}`)
                  .join(' / ');
                const use = () => {
                  const { state, messages: msgs } = takeDose(drugState, key, { isDwarf });
                  state[key] = { ...state[key], consumed: (rec.consumed ?? 0) + 1 };
                  save(state, key, msgs);
                };
                const finish = () => { const { state, messages: msgs } = finishDose(drugState, key); save(state, key, msgs); };
                return (
                  <React.Fragment key={key}>
                    <TableRow>
                      <TableCell component="th" scope="row">
                        {key}
                        <div style={{ fontSize: '0.75em', color: '#555' }}>{def.page.replace('mm.', 'M&M p. ')} · Fix {def.fix} · Edge {def.edge.join('/')}</div>
                      </TableCell>
                      <TableCell align="center">{left}</TableCell>
                      <TableCell align="center">{STATUS[rec.status] ?? rec.status}</TableCell>
                      <TableCell align="center">{addText || '—'}</TableCell>
                      <TableCell align="center">{currentTolerance(def, rec)}{rec.tolerant ? ' (tolerant)' : ''}</TableCell>
                      <TableCell align="center">{rec.doses}</TableCell>
                      <TableCell>
                        <button type="button" style={btn} disabled={!onChangeDrugState || left < 1} onClick={use}>Use dose</button>
                        {rec.status === 'high' && <button type="button" style={btn} onClick={finish}>Wears off</button>}
                        {rec.status === 'crashing' && <button type="button" style={btn} onClick={() => save(endCrash(drugState, key), key, ['Crash over.'])}>Crash over</button>}
                        <div style={{ fontSize: '0.75em', marginTop: 2 }}>
                          {['M', 'P'].filter((t) => def.addiction[t] !== undefined).map((t) => (
                            <label key={t} style={{ marginRight: 8 }}>
                              <input type="checkbox" checked={Boolean(rec.addicted[t])} disabled={!onChangeDrugState}
                                onChange={(e) => save(setAddicted(drugState, key, t, e.target.checked), key)} />
                              {` Addicted (${t})`}
                            </label>
                          ))}
                          <label>
                            <input type="checkbox" checked={rec.tolerant} disabled={!onChangeDrugState}
                              onChange={(e) => save(setTolerant(drugState, key, e.target.checked), key)} />
                            {' Tolerant'}
                          </label>
                        </div>
                      </TableCell>
                    </TableRow>
                    {messages[key]?.length > 0 && (
                      <TableRow>
                        <TableCell colSpan={7} style={{ fontSize: '0.8em', background: 'rgba(25,118,210,0.05)' }}>
                          <ul style={{ margin: 0, paddingLeft: 18 }}>
                            {messages[key].map((m, i) => <li key={i}>{m}</li>)}
                          </ul>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </SRSection>
    </Grid>
  );
};

export default DrugsBlock;
