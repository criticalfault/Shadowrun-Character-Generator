import React from 'react';
import { Grid, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Select, MenuItem } from '@mui/material';
import SRSection from './SRSection';
import { tablePaperSx } from './sheetTheme';
import {
  isSpellHolder,
  sustainedSpells,
  heldForce,
} from '../../utils/sustainingFoci';

const selectSx = {
  fontSize: '0.8rem',
  minWidth: 180,
  backgroundColor: '#fff',
  '& .MuiSelect-select': { py: '4px', px: '8px' },
  '& fieldset': { borderColor: '#aaa' },
};

// Sustaining Spell Foci (SR3) and Spell Locks (SR2) get a "Sustaining" picker so the
// player can swap which known sustained spell the focus is holding during play.
const FociTable = ({ foci, spells, onChangeFoci }) => {
  if (!foci || foci.length === 0) return null;

  const fmtNuyen = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'JPY', maximumFractionDigits: 0 }).format(n);
  const hasHolders = foci.some(isSpellHolder);
  const choices = sustainedSpells(spells);

  const setSpell = (index, spellName) => {
    const next = foci.map((f, i) => {
      if (i !== index) return f;
      if (!spellName) return { ...f, SustainedSpell: '', SustainedForce: null };
      const spell = choices.find((s) => s.Name === spellName);
      // Keep the stored Force when re-selecting a spell that's no longer known.
      const force = spell ? heldForce(f, spell) : f.SustainedForce ?? null;
      return { ...f, SustainedSpell: spellName, SustainedForce: force };
    });
    onChangeFoci?.(next);
  };

  const forceLabel = (focus) => (focus.SustainedForce != null ? ` (F${focus.SustainedForce})` : '');

  const renderHolderCell = (focus, index) => {
    const current = focus.SustainedSpell ?? '';
    const known = !current || choices.some((s) => s.Name === current);
    const bound = focus.Bound === 'Yes';

    if (!onChangeFoci) {
      return current ? `${current}${forceLabel(focus)}` : <span style={{ color: '#999' }}>Empty</span>;
    }

    return (
      <div className="sr-focus-spell">
        <Select
          size="small"
          displayEmpty
          disabled={!bound && !current}
          value={current}
          onChange={(e) => setSpell(index, e.target.value)}
          renderValue={(v) => (v
            ? `${v}${forceLabel(focus)}${known ? '' : ' (not known)'}`
            : <span style={{ color: '#999' }}>{bound ? 'Empty' : 'Bind focus first'}</span>)}
          sx={selectSx}
        >
          <MenuItem value=""><em>Empty</em></MenuItem>
          {!known && <MenuItem value={current} sx={{ fontSize: '0.85rem' }}>{current} (not known)</MenuItem>}
          {choices.length === 0 && (
            <MenuItem disabled sx={{ fontSize: '0.85rem' }}>No sustained spells known</MenuItem>
          )}
          {choices.map((spell, i) => {
            const force = heldForce(focus, spell);
            const castDown = force != null && String(force) !== String(spell.Rating);
            return (
              <MenuItem key={spell.Name + i} value={spell.Name} sx={{ fontSize: '0.85rem' }}>
                {spell.Name}
                <span style={{ marginLeft: 8, fontSize: '0.8em', color: '#777' }}>
                  F{spell.Rating}{castDown ? ` · cast at F${force}` : ''}
                </span>
              </MenuItem>
            );
          })}
        </Select>
        {!bound && current && <div className="sr-chip-warning">Focus not bound</div>}
      </div>
    );
  };

  return (
    <Grid size={12}>
      <SRSection title="Foci">
        <TableContainer component={Paper} sx={tablePaperSx}>
          <Table size="small" className="shadowrun-table">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell align="center">Rating</TableCell>
                <TableCell align="right">Cost</TableCell>
                <TableCell align="center">Karma</TableCell>
                <TableCell align="center">Bound</TableCell>
                {hasHolders && <TableCell>Sustaining</TableCell>}
                <TableCell>Notes</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {foci.map((item, index) => (
                <TableRow key={item.Name + index}>
                  <TableCell component="th" scope="row">
                    {item.Name}{item.Extra ? ` (${item.Extra})` : ''}
                  </TableCell>
                  <TableCell align="center">{item.Rating}</TableCell>
                  <TableCell align="right">{fmtNuyen(item.Cost)}</TableCell>
                  <TableCell align="center">{item.KarmaCost}</TableCell>
                  <TableCell align="center">{item.Bound}</TableCell>
                  {hasHolders && (
                    <TableCell>{isSpellHolder(item) ? renderHolderCell(item, index) : ''}</TableCell>
                  )}
                  <TableCell>{item.Notes ?? ''}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </SRSection>
    </Grid>
  );
};

export default FociTable;
