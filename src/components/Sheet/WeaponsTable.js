import React from 'react';
import { Grid, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper } from '@mui/material';
import SRSection from './SRSection';
import { tablePaperSx } from './sheetTheme';
import Ranges from '../../data/ranges.json';
import { applyWeaponMods } from '../WeaponModsModal';
import { AMMO_TYPES, ammoDamage, canSwapAmmo, ownedAmmoTypes } from '../../utils/ammo';

const getRangesFromName = (name) => {
  for (const key of Object.keys(Ranges)) {
    if (name.includes(key)) return Ranges[key];
  }
  return { short: 'N/A', medium: 'N/A', long: 'N/A', extreme: 'N/A' };
};

const WeaponsTable = ({ gear, onChangeGear, edition = 'SR3' }) => {
  if (!gear || gear.length === 0) return null;
  // Keep each weapon's place in the gear list so the loaded ammo can be saved on it
  const weapons = gear.map((item, gearIndex) => ({ item, gearIndex })).filter(({ item }) => item.Damage);
  const owned = ownedAmmoTypes(gear);
  const setAmmo = (gearIndex, key) => {
    if (!onChangeGear) return;
    onChangeGear(gear.map((g, i) => (i === gearIndex ? { ...g, loadedAmmo: key } : g)));
  };
  if (weapons.length === 0) return null;

  return (
    <Grid size={12}>
      <SRSection title="Weapons">
        <TableContainer component={Paper} sx={tablePaperSx}>
          <Table size="small" className="shadowrun-table">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell align="center">Conceal</TableCell>
                <TableCell align="center">Mode</TableCell>
                <TableCell align="center">Damage</TableCell>
                <TableCell align="center">RC</TableCell>
                <TableCell align="center">Ammo</TableCell>
                <TableCell align="center">Short</TableCell>
                <TableCell align="center">Med</TableCell>
                <TableCell align="center">Long</TableCell>
                <TableCell align="center">Ext</TableCell>
                <TableCell>Notes</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {weapons.map(({ item, gearIndex }, index) => {
                const range    = getRangesFromName(item.Name);
                const modified = applyWeaponMods(item, item.weaponMods ?? []);
                const hasMods  = (item.weaponMods ?? []).length > 0;
                // Ammo swapping uses SR3 / Cannon Companion rules; SR2 gets its own pass later
                const swappable = edition === 'SR3' && canSwapAmmo(item);
                const loaded   = swappable ? (item.loadedAmmo ?? 'Regular') : 'Regular';
                const withAmmo = ammoDamage(item, loaded, modified.damage);
                return (
                  <TableRow key={item.Name + index}>
                    <TableCell component="th" scope="row">
                      {item.Name}
                      {hasMods && <span style={{ fontSize: '0.75em', color: '#555', marginLeft: 5 }}>({item.weaponMods.length} mod{item.weaponMods.length > 1 ? 's' : ''})</span>}
                    </TableCell>
                    <TableCell align="center">{modified.conceal}</TableCell>
                    <TableCell align="center">{modified.mode || '—'}</TableCell>
                    <TableCell align="center">
                      {withAmmo.damage}
                      {swappable && (
                        <div>
                          <select
                            aria-label={`Ammo loaded in ${item.Name}`}
                            value={loaded}
                            onChange={(e) => setAmmo(gearIndex, e.target.value)}
                            disabled={!onChangeGear}
                            style={{ fontSize: '0.75em', marginTop: 2 }}
                          >
                            {AMMO_TYPES.map((t) => (
                              <option key={t.key} value={t.key}>{t.label}{owned.has(t.key) ? ' (owned)' : ''}</option>
                            ))}
                          </select>
                        </div>
                      )}
                    </TableCell>
                    <TableCell align="center">{modified.recoilComp > 0 ? `+${modified.recoilComp}` : '—'}</TableCell>
                    <TableCell align="center">{item.Ammunition ?? 'N/A'}</TableCell>
                    <TableCell align="center">{range.short}</TableCell>
                    <TableCell align="center">{range.medium}</TableCell>
                    <TableCell align="center">{range.long}</TableCell>
                    <TableCell align="center">{range.extreme}</TableCell>
                    <TableCell>
                      {item.Notes ?? ''}
                      {withAmmo.note && (
                        <div style={{ fontSize: '0.8em', marginTop: item.Notes ? 4 : 0 }}>
                          <strong>{withAmmo.type.label}:</strong> {withAmmo.note}
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </SRSection>
    </Grid>
  );
};

export default WeaponsTable;
