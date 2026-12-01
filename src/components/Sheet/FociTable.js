import React from 'react';
import { Grid, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Select, MenuItem } from '@mui/material';
import SRSection from './SRSection';
import { tablePaperSx } from './sheetTheme';
import {
  isSpellHolder,
  sustainedSpells,
  spellBlockReason,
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
    const next = foci.map((f, i) => (i === index ? { ...f, SustainedSpell: spellName || '' } : f));
    onChangeFoci?.(next);
  };

  const renderHolderCell = (focus, index) => {
    const current = focus.SustainedSpell ?? '';
    const known = !current || choices.some((s) => s.Name === current);
    const bound = focus.Bound === 'Yes';

    if (!onChangeFoci) {
      return current || <span style={{ color: '#999' }}>Empty</span>;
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
            ? `${v}${known ? '' : ' (not known)'}`
            : <span style={{ color: '#999' }}>{bound ? 'Empty' : 'Bind focus first'}</span>)}
          sx={selectSx}
        >
          <MenuItem value=""><em>Empty</em></MenuItem>
          {!known && <MenuItem value={current} sx={{ fontSize: '0.85rem' }}>{current} (not known)</MenuItem>}
          {choices.length === 0 && (
            <MenuItem disabled sx={{ fontSize: '0.85rem' }}>No sustained spells known</MenuItem>
          )}
          {choices.map((spell, i) => {
            const reason = spellBlockReason(focus, spell);
            return (
              <MenuItem key={spell.Name + i} value={spell.Name} disabled={!!reason} sx={{ fontSize: '0.85rem' }}>
                {spell.Name}
                <span style={{ marginLeft: 8, fontSize: '0.8em', color: '#777' }}>
                  F{spell.Rating}{reason ? ` · ${reason}` : ''}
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
