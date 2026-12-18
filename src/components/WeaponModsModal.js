// Modify window for stock firearms on the Gear tab (SR3).
// Cannon Companion pp. 79–84: each modification once per gun, one item per
// mount location, must fit the frame's FCU; parts cost DP × 8 nuyen.
import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal, Box, Typography, Button, Divider, Paper, Select, MenuItem, FormControl, InputLabel,
  Alert, Checkbox, FormControlLabel,
} from '@mui/material';
import weaponFrames from '../data/SR3/WeaponFrames';
import WeaponModsEditor from './WeaponModsEditor';
import {
  computeCustomization, defaultSetup, stockFrame, stockRemainingFcu, isLegacyMods,
  guessFrame, STOCK_MARK_UP, MOUNT_LOCATIONS,
} from '../utils/weaponCustomize';

const modalStyle = {
  position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
  width: 'min(960px, 95vw)', maxHeight: '90vh', overflowY: 'auto', bgcolor: 'background.paper',
  border: '1px solid #555', borderRadius: 2, boxShadow: 24, p: 3,
};

// Kept for the Gear tab and Sheet tables: the gun's stats with its mods.
export function applyWeaponMods(weapon, weaponMods = []) {
  const c = computeCustomization(weapon, weapon?.weaponModSetup, weaponMods);
  return { conceal: c.conceal, mode: c.mode, damage: c.damage, recoilComp: c.recoilComp, tnMod: 0, cost: c.cost };
}

function StatDelta({ base, modified }) {
  if (String(base) === String(modified)) return <span>{base}</span>;
  return (
    <span>
      <span style={{ textDecoration: 'line-through', opacity: 0.5 }}>{base}</span>{' '}
      <span style={{ fontWeight: 'bold' }}>{modified}</span>
    </span>
  );
}

function Stat({ label, children, color }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography variant="body1" fontWeight="bold" color={color}>{children}</Typography>
    </Box>
  );
}

export default function WeaponModsModal({ open, weapon, weaponIndex, onClose, onSave }) {
  const [setup, setSetup] = useState(null);
  const [mods, setMods] = useState([]);

  useEffect(() => {
    if (!weapon) return;
    const s = weapon.weaponModSetup ?? defaultSetup(weapon);
    setSetup(s);
    setMods(computeCustomization(weapon, s, weapon.weaponMods ?? []).mods);
  }, [weapon, weaponIndex]);

  const result = useMemo(
    () => (weapon && setup ? computeCustomization(weapon, setup, mods) : null),
    [weapon, setup, mods],
  );

  if (!weapon || !setup || !result) return null;

  const frame = stockFrame(weapon, setup);
  const baseFrame = weaponFrames[setup.frameKey];
  const legacy = isLegacyMods(weapon.weaponMods ?? []);
  const guessed = guessFrame(weapon);

  const changeSetup = (next) => {
    setSetup(next);
    // Re-place mods on the new frame's mounts.
    setMods(computeCustomization(weapon, next, mods.map(({ mount, builtIn, ...rest }) => rest)).mods);
  };

  const handleSave = () => {
    onSave(weaponIndex, mods, setup);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose}>
      <Box sx={modalStyle}>
        <Typography variant="h6">Modify: {weapon.Name}</Typography>
        <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
          Cannon Companion pp. 79–84. Each modification once per gun; one item per mount; must fit the frame's FCU.
          Parts for a gun you own cost DP × {STOCK_MARK_UP}¥.
        </Typography>

        {legacy && (
          <Alert severity="info" sx={{ mb: 2 }}>
            These modifications were saved by the old Modify window and have been converted. Check the mounts and save to keep them.
          </Alert>
        )}

        {/* Frame and factory fittings */}
        <Paper variant="outlined" sx={{ p: 1.5, mb: 2 }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center' }}>
            <FormControl size="small" sx={{ minWidth: 220 }}>
              <InputLabel shrink>Frame (CC p. 75)</InputLabel>
              <Select
                label="Frame (CC p. 75)"
                value={setup.frameKey ?? ''}
                displayEmpty
                onChange={(e) => changeSetup({ ...setup, frameKey: e.target.value || null, occupiedMounts: [] })}
              >
                <MenuItem value="" disabled>Choose a frame</MenuItem>
                {Object.keys(weaponFrames).map((k) => (
                  <MenuItem key={k} value={k}>{k}{k === guessed ? ' (matches weapon type)' : ''}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControlLabel
              control={
                <Checkbox
                  size="small"
                  checked={!!setup.factorySmartgun}
                  onChange={(e) => changeSetup({ ...setup, factorySmartgun: e.target.checked })}
                />
              }
              label={<Typography variant="body2">Has a built-in smartgun system</Typography>}
            />
          </Box>
          <Typography variant="body2" sx={{ mt: 1 }}>
            <strong>Factory accessories:</strong> {weapon.Accessories || 'None listed'}
          </Typography>
          {baseFrame && baseFrame.Mounts.length > 0 && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
              <Typography variant="body2">Mounts already taken by factory accessories:</Typography>
              {MOUNT_LOCATIONS.filter((m) => baseFrame.Mounts.includes(m)).map((m) => (
                <FormControlLabel
                  key={m}
                  control={
                    <Checkbox
                      size="small"
                      checked={(setup.occupiedMounts ?? []).includes(m)}
                      onChange={(e) => changeSetup({
                        ...setup,
                        occupiedMounts: e.target.checked
                          ? [...(setup.occupiedMounts ?? []), m]
                          : (setup.occupiedMounts ?? []).filter((x) => x !== m),
                      })}
                    />
                  }
                  label={<Typography variant="body2">{m}</Typography>}
                />
              ))}
            </Box>
          )}
          {!setup.frameKey && (
            <Alert severity="warning" sx={{ mt: 1 }}>
              This weapon's type doesn't match a Cannon Companion frame on its own. Choose the closest frame to set its mounts and FCU.
            </Alert>
          )}
        </Paper>

        {/* Stat preview */}
        <Paper variant="outlined" sx={{ p: 1.5, mb: 2, display: 'flex', flexWrap: 'wrap', gap: 3 }}>
          <Stat label="Conceal"><StatDelta base={parseInt(weapon.Concealability ?? 0, 10) || 0} modified={result.conceal} /></Stat>
          <Stat label="Mode"><StatDelta base={weapon.Mode ?? ''} modified={result.mode} /></Stat>
          <Stat label="Damage"><StatDelta base={weapon.Damage ?? ''} modified={result.damage} /></Stat>
          <Stat label="RC from mods" color={result.recoilComp ? 'success.main' : undefined}>+{result.recoilComp}</Stat>
          {frame && <Stat label="FCU used" color={result.fcuUsed > result.fcuCap ? 'error.main' : undefined}>{result.fcuUsed} / {result.fcuCap}</Stat>}
          {frame && (
            <Stat label="Mounts">
              {frame.Mounts.length ? frame.Mounts.map((m) => `${m}: ${result.mountUse[m] ?? 'free'}`).join(', ') : 'None free'}
            </Stat>
          )}
          <Stat label="Mod cost">{result.cost.toLocaleString()}¥</Stat>
        </Paper>

        {result.errors.length > 0 && (
          <Alert severity="error" sx={{ mb: 2, fontSize: '0.85rem' }}>
            {result.errors.map((e, i) => <div key={i}>{e}</div>)}
          </Alert>
        )}

        {frame ? (
          <WeaponModsEditor
            frame={frame}
            design={{ options: {}, mods }}
            onChangeMods={setMods}
            remainingFcu={stockRemainingFcu(weapon, setup)}
            costMultiplier={STOCK_MARK_UP}
            maxListHeight={300}
          />
        ) : null}

        <Divider sx={{ my: 2 }} />
        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={result.errors.length > 0}>Save Modifications</Button>
        </Box>
      </Box>
    </Modal>
  );
}
