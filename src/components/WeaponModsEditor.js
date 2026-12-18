// Installed-modification list and "Add" picker shared by the Weapon Designer
// and the Gear tab's Modify window. Rules: src/utils/weaponDesign.js.
import React, { useState } from 'react';
import {
  Box, Typography, TextField, Button, Chip, Tooltip, Alert, FormControl, InputLabel,
  Select, MenuItem, Checkbox, FormControlLabel, Table, TableBody, TableCell, TableRow,
} from '@mui/material';
import WeaponModifications, { IMAGING_TYPES } from '../data/SR3/WeaponModifications';
import { modBlockReason, newModEntry, freeMountsFor } from '../utils/weaponDesign';

const MOD_CATEGORIES = ['Cosmetic', 'Internal', 'Physical'];
const fmt = (n) => `${n > 0 ? '+' : ''}${n}`;

export function modSummary(frame, mod, costMultiplier) {
  let dp;
  if (mod.dpFrameMultiplier) dp = frame.DPV * mod.dpFrameMultiplier;
  else if (mod.dp != null) dp = mod.dp;
  let dpText;
  if (dp != null) dpText = `DP ${fmt(dp)}${costMultiplier ? ` (${(dp * costMultiplier).toLocaleString()}¥)` : ''}`;
  else if (mod.dpPerRound) dpText = `DP +${mod.dpPerRound}/round${costMultiplier ? ` (${mod.dpPerRound * costMultiplier}¥)` : ''}`;
  else if (mod.imaging) dpText = 'DP by type';
  return [
    dpText,
    mod.fcu ? `FCU ${fmt(mod.fcu)}${mod.fcuR ? ' (r)' : ''}` : null,
    mod.rc ? `RC +${mod.rc}` : null,
    mod.conceal ? `Conceal ${fmt(mod.conceal)}` : null,
    `Mount: ${mod.mount.length ? mod.mount.join('/') : 'None'}`,
  ].filter(Boolean).join(' · ');
}

function InstalledModRow({ frame, design, entry, index, onChange, onRemove, costMultiplier }) {
  const mod = WeaponModifications[entry.key];
  const freeMounts = freeMountsFor(frame, design, entry.key, index);
  const mountChoices = [...new Set([...(entry.mount ? [entry.mount] : []), ...freeMounts])];
  const canAttach = mod.mount.length > 0;

  return (
    <TableRow>
      <TableCell sx={{ fontWeight: 'bold', verticalAlign: 'top' }}>
        {entry.key}
        <Typography variant="caption" color="text.secondary" display="block">{modSummary(frame, mod, costMultiplier)}</Typography>
      </TableCell>
      <TableCell sx={{ verticalAlign: 'top' }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
          {canAttach && (
            <FormControl size="small" sx={{ minWidth: 120 }} disabled={!!entry.builtIn}>
              <InputLabel shrink>Mount</InputLabel>
              <Select
                label="Mount"
                value={entry.builtIn ? '' : (entry.mount ?? '')}
                onChange={(e) => onChange(index, { ...entry, mount: e.target.value })}
              >
                {mountChoices.length === 0 && <MenuItem value="" disabled>No free mount</MenuItem>}
                {mountChoices.map((m) => <MenuItem key={m} value={m}>{m}</MenuItem>)}
              </Select>
            </FormControl>
          )}
          {mod.fcuR && canAttach && (
            <Tooltip title="(r): uses FCU only when permanently built in rather than attached to a mount (CC p. 80)">
              <FormControlLabel
                control={
                  <Checkbox
                    size="small"
                    checked={!!entry.builtIn}
                    onChange={(e) => onChange(index, e.target.checked
                      ? { ...entry, builtIn: true, mount: undefined }
                      : { ...entry, builtIn: false, mount: freeMounts[0] })}
                  />
                }
                label={<Typography variant="body2">Built in</Typography>}
              />
            </Tooltip>
          )}
          {mod.fcuR && !canAttach && <Chip size="small" label="Built in (uses FCU)" variant="outlined" />}
          {mod.dpPerRound && (
            <TextField
              size="small" type="number" label="Rounds added per clip" sx={{ width: 170 }}
              inputProps={{ min: 1, max: mod.maxClipRounds }}
              value={entry.rounds ?? 1}
              onChange={(e) => onChange(index, { ...entry, rounds: Math.max(0, parseInt(e.target.value || '0', 10)) })}
            />
          )}
          {mod.imaging && (
            <FormControl size="small" sx={{ minWidth: 240 }}>
              <InputLabel shrink>Imaging types (up to {mod.maxTypes})</InputLabel>
              <Select
                multiple
                label={`Imaging types (up to ${mod.maxTypes})`}
                value={entry.types ?? []}
                onChange={(e) => onChange(index, { ...entry, types: e.target.value.slice(0, mod.maxTypes) })}
                renderValue={(v) => v.join(' + ')}
              >
                {Object.entries(IMAGING_TYPES).map(([t, d]) => (
                  <MenuItem key={t} value={t}>
                    <Checkbox size="small" checked={(entry.types ?? []).includes(t)} />
                    {t} (DP +{d.dp})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}
        </Box>
        {mod.note && <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>{mod.note}</Typography>}
      </TableCell>
      <TableCell align="right" sx={{ verticalAlign: 'top' }}>
        <Button size="small" color="error" onClick={() => onRemove(index)}>Remove</Button>
      </TableCell>
    </TableRow>
  );
}

export default function WeaponModsEditor({ frame, design, onChangeMods, remainingFcu, costMultiplier, maxListHeight = 360 }) {
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState(null);
  const mods = design.mods ?? [];

  const add = (key) => {
    const { entry, reason } = remainingFcu
      ? newModEntry(frame, design, key, remainingFcu)
      : newModEntry(frame, design, key);
    if (!entry) { setMessage(`${key}: ${reason}`); return; }
    setMessage(null);
    onChangeMods([...mods, entry]);
  };
  const change = (index, entry) => onChangeMods(mods.map((m, i) => (i === index ? entry : m)));
  const remove = (index) => onChangeMods(mods.filter((_, i) => i !== index));

  const keys = Object.keys(WeaponModifications).filter((k) =>
    (frame.Stock || !WeaponModifications[k].customizeOnly) &&
    (search === '' || k.toLowerCase().includes(search.toLowerCase())));

  return (
    <Box>
      {mods.length > 0 && (
        <Table size="small" sx={{ mb: 2 }}>
          <TableBody>
            {mods.map((entry, i) => (
              <InstalledModRow
                key={entry.key} frame={frame} design={design} entry={entry} index={i}
                onChange={change} onRemove={remove} costMultiplier={costMultiplier}
              />
            ))}
          </TableBody>
        </Table>
      )}

      {message && <Alert severity="warning" sx={{ mb: 1 }} onClose={() => setMessage(null)}>{message}</Alert>}

      <TextField size="small" fullWidth label="Search modifications…" sx={{ mb: 1.5 }} value={search} onChange={(e) => setSearch(e.target.value)} />
      <Box sx={{ maxHeight: maxListHeight, overflowY: 'auto' }}>
        {MOD_CATEGORIES.map((cat) => {
          const catKeys = keys.filter((k) => WeaponModifications[k].category === cat);
          if (!catKeys.length) return null;
          return (
            <Box key={cat} sx={{ mb: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 'bold', mt: 1 }}>{cat}</Typography>
              {catKeys.map((key) => {
                const mod = WeaponModifications[key];
                const isInstalled = mods.some((m) => m.key === key);
                const reason = isInstalled ? null : modBlockReason(frame, design, key);
                return (
                  <Box key={key} sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 0.25, opacity: reason ? 0.5 : 1 }}>
                    <Button
                      size="small" variant="outlined" sx={{ minWidth: 72 }}
                      disabled={isInstalled || !!reason}
                      onClick={() => add(key)}
                      aria-label={`Add ${key}`}
                    >
                      {isInstalled ? 'Added' : 'Add'}
                    </Button>
                    <Tooltip title={[mod.note, `Skill: ${mod.skill}`, `TN ${mod.tn} / ${mod.hours} h`, `Tools: ${mod.tools}`, mod.page].filter(Boolean).join(' — ')} placement="right">
                      <Box>
                        <Typography variant="body2" component="span">{key}</Typography>{' '}
                        <Typography variant="caption" color="text.secondary">({modSummary(frame, mod, costMultiplier)})</Typography>
                        {reason && <Typography variant="caption" color="warning.main" display="block">{reason}</Typography>}
                      </Box>
                    </Tooltip>
                  </Box>
                );
              })}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
