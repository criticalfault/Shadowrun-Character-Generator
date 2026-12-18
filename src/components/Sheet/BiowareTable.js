import React from 'react';
import { Grid, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, IconButton, Checkbox, Tooltip } from '@mui/material';
import SRSection from './SRSection';
import { tablePaperSx } from './sheetTheme';
import BiowareEffects from '../BiowareEffects';
import { getBiowareDrawbacks, effectiveStressLevel, stressTestDice, stressEffectsFor } from '../../utils/bioware';

const LEVEL_COLORS = { Light: '#b26a00', Moderate: '#d84315', Serious: '#b71c1c', Deadly: '#000' };

// Bioware on the sheet, with per-implant Stress (Man & Machine pp. 124-128) when editable.
const BiowareTable = ({ bioware, character, onChangeBioware, edition = 'SR3' }) => {
  if (!bioware || bioware.length === 0) return null;

  const { systemOverstress } = getBiowareDrawbacks({ ...character, bioware });
  const editable = !!onChangeBioware;

  const update = (index, changes) =>
    onChangeBioware(bioware.map((b, i) => (i === index ? { ...b, ...changes } : b)));
  const setPoints = (index, points) => update(index, { StressPoints: Math.max(0, points) });

  return (
    <Grid size={12}>
      <SRSection title="Bioware">
        <TableContainer component={Paper} sx={tablePaperSx}>
          <Table size="small" className="shadowrun-table">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell align="center">Bio Index</TableCell>
                <TableCell align="center">Stress</TableCell>
                <TableCell align="center">Level</TableCell>
                <TableCell align="center">Stress Test</TableCell>
                <TableCell>Notes</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {bioware.map((item, index) => {
                const points = parseInt(item.StressPoints, 10) || 0;
                const level = effectiveStressLevel(item, systemOverstress);
                const effects = stressEffectsFor(item, level);
                return (
                  <TableRow key={item.Name + index}>
                    <TableCell component="th" scope="row">{item.Name}</TableCell>
                    <TableCell align="center">{item.BioIndex ?? '—'}</TableCell>
                    <TableCell align="center" sx={{ whiteSpace: 'nowrap' }}>
                      {editable && (
                        <IconButton size="small" className="no-print" aria-label={`Remove Stress from ${item.Name}`}
                          disabled={points === 0} onClick={() => setPoints(index, points - 1)}>−</IconButton>
                      )}
                      {points}
                      {editable && (
                        <IconButton size="small" className="no-print" aria-label={`Add Stress to ${item.Name}`}
                          onClick={() => setPoints(index, points + 1)}>+</IconButton>
                      )}
                      {editable && (
                        <Tooltip title="Failed a Stress Test (implant is at Deadly)">
                          <Checkbox size="small" className="no-print" checked={!!item.StressFailed}
                            inputProps={{ 'aria-label': `${item.Name} failed Stress Test` }}
                            onChange={(e) => update(index, { StressFailed: e.target.checked })} />
                        </Tooltip>
                      )}
                    </TableCell>
                    <TableCell align="center" sx={{ fontWeight: 700, color: LEVEL_COLORS[level] }}>
                      {level ?? '—'}{item.StressFailed ? ' (failed)' : ''}
                    </TableCell>
                    <TableCell align="center">
                      {stressTestDice(item)}d6{points > 0 ? ` vs TN ${points}` : ''}
                    </TableCell>
                    <TableCell>
                      {item.Notes ?? ''}
                      {effects.map((e) => (
                        <div key={e.level} style={{ color: LEVEL_COLORS[e.level] }}>{e.level} Stress: {e.text}</div>
                      ))}
                      {level && effects.length === 0 && (
                        <div style={{ color: LEVEL_COLORS[level] }}>
                          {level} Stress: see item description{item.BookPage ? ` (${item.BookPage})` : ''}
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
        {/* Stress and drawbacks follow Man & Machine (SR3). */}
        {edition === 'SR3' && <BiowareEffects character={{ ...character, bioware }} compact />}
      </SRSection>
    </Grid>
  );
};

export default BiowareTable;
