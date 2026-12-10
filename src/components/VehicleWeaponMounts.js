import React, { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import {
  MOUNT_TYPES, WEAPON_CLASSES, getVehicleMounts, mountPointUsage, mountLabel, classifyWeapon, canMount,
  ammoCapacity, mountWeapon, unmountWeapon, updateMountedWeapon, fireMountedWeapon, reloadMountedWeapon,
  gearWeapons, mountedCounts, availableCount, orphanedWeapons,
} from '../utils/vehicleWeaponMounts';

const CLASS_OPTIONS = Object.entries(WEAPON_CLASSES).filter(([k]) => k !== 'unknown');

// Picker: lists the character's gear weapons and whether each fits this mount.
function MountWeaponDialog({ open, mount, gear, counts, vehicleWeaponTypes, ammoTypes, onClose, onMount }) {
  const [classOverrides, setClassOverrides] = useState({});
  const [binCF, setBinCF] = useState('');
  const [ammoType, setAmmoType] = useState('Standard');
  if (!mount) return null;

  const weapons = gearWeapons(gear);
  const bin = binCF === '' ? mount.defaultBinCF : parseFloat(binCF) || 0;
  const rows = weapons.map((w, i) => {
    const key = w.uid ?? `${w.Name}-${i}`;
    const weaponClass = classOverrides[key] ?? classifyWeapon(w, vehicleWeaponTypes);
    const fit = canMount(mount.type, weaponClass);
    const free = availableCount(w, counts);
    const capacity = ammoCapacity(w, weaponClass, bin);
    return { w, key, weaponClass, fit, free, capacity };
  }).sort((a, b) => Number(b.fit.ok && b.free > 0) - Number(a.fit.ok && a.free > 0));

  const close = () => { setClassOverrides({}); setBinCF(''); setAmmoType('Standard'); onClose(); };

  return (
    <Dialog open={open} onClose={close} maxWidth="md" fullWidth>
      <DialogTitle>Mount a weapon — {mountLabel(mount)}</DialogTitle>
      <DialogContent dividers>
        <Typography variant="body2" sx={{ mb: 1 }}>
          {mount.type === 'firmpoint' || mount.type === 'pintle'
            ? 'Firmpoint-sized: LMGs and smaller weapons only (Rigger 3).'
            : mount.type === 'ring'
              ? 'Ring mount: LMGs and man-portable heavy weapons.'
              : 'Hardpoint: MMGs, HMGs, assault cannons and other heavy or vehicle weapons, or anything a firmpoint takes.'}
          {!MOUNT_TYPES[mount.type].remote && ' Cannot be fired remotely by a rigger or drone pilot.'}
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, mb: 2, flexWrap: 'wrap' }}>
          <TextField
            size="small" type="number" label="Ammo bin (CF)" sx={{ width: 160 }}
            inputProps={{ step: 0.2, min: 0 }}
            value={binCF === '' ? mount.defaultBinCF : binCF}
            onChange={(e) => setBinCF(e.target.value)}
            helperText="0.2 CF = 2,000 LMG / 200 MMG / 20 cannon rds"
          />
          <TextField
            select size="small" label="Ammo loaded" sx={{ minWidth: 220 }}
            value={ammoType} onChange={(e) => setAmmoType(e.target.value)}
            helperText="Mounts take belted ammunition only"
          >
            {['Standard', ...ammoTypes].map((a) => <MenuItem key={a} value={a}>{a}</MenuItem>)}
          </TextField>
        </Box>
        {rows.length === 0 ? (
          <Typography>No firearms in this character's gear. Buy weapons on the Gear tab first.</Typography>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Weapon</TableCell>
                <TableCell>Damage / Mode</TableCell>
                <TableCell>Class</TableCell>
                <TableCell>Ammo in mount</TableCell>
                <TableCell>Fits?</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map(({ w, key, weaponClass, fit, free, capacity }) => (
                <TableRow key={key} sx={{ opacity: fit.ok && free > 0 ? 1 : 0.6 }}>
                  <TableCell>{w.Name}{(parseInt(w.Amount, 10) || 1) > 1 ? ` x${w.Amount}` : ''}</TableCell>
                  <TableCell>{w.Damage} / {w.Mode}</TableCell>
                  <TableCell>
                    <Select
                      size="small" variant="standard" value={weaponClass}
                      onChange={(e) => setClassOverrides({ ...classOverrides, [key]: e.target.value })}
                    >
                      {weaponClass === 'unknown' && <MenuItem value="unknown">Unclassified</MenuItem>}
                      {CLASS_OPTIONS.map(([k, c]) => <MenuItem key={k} value={k}>{c.short}</MenuItem>)}
                    </Select>
                  </TableCell>
                  <TableCell>
                    {capacity.total}
                    {capacity.bins > 0 && <span style={{ opacity: 0.6 }}> ({capacity.base} + {capacity.bins} bin)</span>}
                    {capacity.total === 0 && capacity.belt && <div style={{ fontSize: '0.75rem', color: '#e65100' }}>Belt-fed: add an ammo bin</div>}
                  </TableCell>
                  <TableCell>
                    {free === 0
                      ? <Chip size="small" label="Already mounted" />
                      : fit.ok
                        ? <Chip size="small" color="success" label="Fits" />
                        : <Chip size="small" color="error" label="No" title={fit.reason} />}
                    {!fit.ok && free > 0 && <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>{fit.reason}</div>}
                  </TableCell>
                  <TableCell>
                    <Button
                      size="small" variant="contained" disabled={!fit.ok || free === 0}
                      onClick={() => { onMount(w, weaponClass, { binCF: bin, ammoType }); close(); }}
                    >
                      Mount
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </DialogContent>
      <DialogActions><Button onClick={close}>Cancel</Button></DialogActions>
    </Dialog>
  );
}

function AmmoTracker({ mountKey, weapon, vehicle, onChange }) {
  const cap = ammoCapacity(weapon, weapon.weaponClass, weapon.binCF);
  const modes = String(weapon.mode || 'SS').toUpperCase().split('/').map((m) => m.trim()).filter((m) => ['SS', 'SA', 'BF', 'FA'].includes(m));
  const low = cap.total > 0 && weapon.ammoLoaded <= cap.total * 0.1;
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mt: 0.5 }}>
      <TextField
        size="small" type="number" label="Rounds" sx={{ width: 110 }}
        inputProps={{ min: 0, max: cap.total }}
        value={weapon.ammoLoaded}
        onChange={(e) => onChange(updateMountedWeapon(vehicle, mountKey, { ammoLoaded: e.target.value }))}
      />
      <Typography variant="body2" sx={{ color: low ? 'error.main' : 'text.secondary' }}>
        / {cap.total}{cap.bins > 0 ? ` (${cap.base} + ${cap.bins} in ${weapon.binCF} CF bin)` : ''}
      </Typography>
      {[...new Set(modes)].map((m) => (
        <Button
          key={m} size="small" variant="outlined" disabled={weapon.ammoLoaded <= 0}
          onClick={() => onChange(fireMountedWeapon(vehicle, mountKey, m))}
        >
          Fire {m}
        </Button>
      ))}
      <Button size="small" onClick={() => onChange(reloadMountedWeapon(vehicle, mountKey))}>Reload</Button>
      <TextField
        size="small" type="number" label="Bin CF" sx={{ width: 90 }}
        inputProps={{ step: 0.2, min: 0 }}
        value={weapon.binCF}
        onChange={(e) => onChange(updateMountedWeapon(vehicle, mountKey, { binCF: parseFloat(e.target.value) || 0 }))}
      />
      <Typography variant="caption" sx={{ opacity: 0.7 }}>Ammo: {weapon.ammoType}</Typography>
    </Box>
  );
}

// Weapon mounts section on a vehicle or drone card.
export default function VehicleWeaponMounts({ vehicle, onChange, gear = [], allVehicles = [], allDrones = [], vehicleWeaponTypes = {} }) {
  const [pickerMount, setPickerMount] = useState(null);
  const mounts = getVehicleMounts(vehicle);
  const orphans = orphanedWeapons(vehicle);
  if (mounts.length === 0 && orphans.length === 0) return null;

  const usage = mountPointUsage(vehicle);
  const counts = mountedCounts(allVehicles, allDrones);
  const ammoTypes = [...new Set((gear || []).filter((g) => g.Type === 'Ammunition').map((g) => g.Name))];

  return (
    <Box sx={{ typography: 'body2', textAlign: 'left', p: 1, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <Typography variant="subtitle2">Weapon Mounts</Typography>
        <Chip
          size="small" color={usage.over ? 'error' : 'default'}
          label={`Mount points ${usage.used} / Body ${usage.body}`}
          title="Rigger 3: hardpoints count 2, firmpoints 1; total may not exceed Body"
        />
      </Box>
      {usage.over && (
        <Typography variant="body2" color="error" sx={{ mb: 1 }}>
          Too many mounts: hardpoints (2 each) plus firmpoints (1 each) may not exceed the vehicle's Body.
        </Typography>
      )}
      {mounts.map((mount) => {
        const weapon = vehicle.mountedWeapons?.[mount.key];
        return (
          <Box key={mount.key} sx={{ py: 1, borderTop: '1px dashed', borderColor: 'divider' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
              <strong>{mountLabel(mount)}</strong>
              {!MOUNT_TYPES[mount.type].remote && <Chip size="small" label="manual only" variant="outlined" />}
              {weapon ? (
                <>
                  <span>— {weapon.name} ({weapon.damage}, {weapon.mode})</span>
                  <Button size="small" onClick={() => setPickerMount(mount)}>Swap</Button>
                  <Button size="small" color="error" onClick={() => onChange(unmountWeapon(vehicle, mount.key))}>Unmount</Button>
                </>
              ) : (
                <>
                  <span style={{ opacity: 0.6 }}>— empty</span>
                  <Button size="small" variant="outlined" onClick={() => setPickerMount(mount)}>Mount Weapon</Button>
                </>
              )}
            </Box>
            {weapon && <AmmoTracker mountKey={mount.key} weapon={weapon} vehicle={vehicle} onChange={onChange} />}
          </Box>
        );
      })}
      {orphans.map((w) => (
        <Box key={w.key} sx={{ py: 1, borderTop: '1px dashed', borderColor: 'divider', color: 'warning.main' }}>
          {w.name} is on a mount that was removed.
          <Button size="small" onClick={() => onChange(unmountWeapon(vehicle, w.key))}>Return to gear</Button>
        </Box>
      ))}
      <MountWeaponDialog
        open={!!pickerMount}
        mount={pickerMount}
        gear={gear}
        counts={counts}
        vehicleWeaponTypes={vehicleWeaponTypes}
        ammoTypes={ammoTypes}
        onClose={() => setPickerMount(null)}
        onMount={(w, cls, opts) => onChange(mountWeapon(vehicle, pickerMount, w, cls, opts))}
      />
    </Box>
  );
}
