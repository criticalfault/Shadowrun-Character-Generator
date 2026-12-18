import React, { useState, useMemo } from 'react';
import {
  Box, Typography, TextField, Button, Chip, Divider, Tooltip, Alert, Paper, Grid,
  FormControl, InputLabel, Select, MenuItem, Checkbox, IconButton,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import SaveIcon from '@mui/icons-material/Save';
import DownloadIcon from '@mui/icons-material/Download';
import UploadIcon from '@mui/icons-material/Upload';
import weaponFrames from '../data/SR3/WeaponFrames';
import WeaponModsEditor from './WeaponModsEditor';
import WeaponOptions, { AMMO_LOADING, AMMO_LOAD_LABELS, FIRING_MODE_COSTS } from '../data/SR3/WeaponOptions';
import {
  computeWeaponDesign, emptyDesign, optionCap, optionBlockReason, DAMAGE_LEVELS,
} from '../utils/weaponDesign';

function fmt(n) {
  return `${n > 0 ? '+' : ''}${n}`;
}

function optionSummary(opt) {
  return [
    opt.dp ? `DP ${fmt(opt.dp)}` : null,
    opt.fcu ? `FCU ${fmt(opt.fcu)}` : null,
    opt.weight ? `Wt ${fmt(opt.weight)}` : null,
    opt.conceal ? `Conceal ${fmt(opt.conceal)}` : null,
    opt.rc ? `RC ${fmt(opt.rc)}` : null,
    opt.power ? `Power ${fmt(opt.power)}` : null,
  ].filter(Boolean).join(' · ');
}

function StatDisplay({ label, value, unit }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 0.25 }}>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      <Typography variant="body2" fontWeight="bold">{value}{unit ? ` ${unit}` : ''}</Typography>
    </Box>
  );
}

function OptionRow({ frame, design, name, onSetLevel, onSetMetatype }) {
  const opt = WeaponOptions[name] ?? {};
  const cap = optionCap(frame, name, design);
  const lvl = design.options?.[name] ?? 0;
  const reason = lvl === 0 ? optionBlockReason(frame, design, name) : null;
  const summary = optionSummary(opt);
  const tip = [opt.note, opt.page].filter(Boolean).join(' — ');
  const levelled = (opt.maxLevel ?? 1) > 1;

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 0.25, opacity: reason ? 0.5 : 1 }}>
      {levelled ? (
        <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 104 }}>
          <IconButton size="small" disabled={lvl <= 0} onClick={() => onSetLevel(name, lvl - 1)} aria-label={`Remove a level of ${name}`}>
            <RemoveIcon fontSize="small" />
          </IconButton>
          <Typography variant="body2" sx={{ width: 40, textAlign: 'center' }}>{lvl}/{cap}</Typography>
          <IconButton size="small" disabled={!!reason || lvl >= cap} onClick={() => onSetLevel(name, lvl + 1)} aria-label={`Add a level of ${name}`}>
            <AddIcon fontSize="small" />
          </IconButton>
        </Box>
      ) : (
        <Box sx={{ minWidth: 104, display: 'flex', justifyContent: 'center' }}>
          <Checkbox size="small" checked={lvl > 0} disabled={!!reason} onChange={() => onSetLevel(name, lvl > 0 ? 0 : 1)} />
        </Box>
      )}
      <Tooltip title={reason ?? tip} placement="right">
        <Box>
          <Typography variant="body2" component="span">{name}{levelled ? ' (per level)' : ''}</Typography>{' '}
          {summary && <Typography variant="caption" color="text.secondary">({summary})</Typography>}
          {reason && <Typography variant="caption" color="warning.main" display="block">{reason}</Typography>}
        </Box>
      </Tooltip>
      {opt.special === 'metatype' && lvl > 0 && (
        <Select size="small" value={design.metatype ?? 'Troll'} onChange={(e) => onSetMetatype(e.target.value)} sx={{ ml: 'auto', minWidth: 100 }}>
          <MenuItem value="Troll">Troll</MenuItem>
          <MenuItem value="Dwarf">Dwarf</MenuItem>
        </Select>
      )}
    </Box>
  );
}

export default function WeaponDesigner({ edition = 'SR3', onSave }) {
  const [weaponName, setWeaponName] = useState('Custom Weapon');
  const [frameKey, setFrameKey] = useState('Heavy Pistol');
  const [design, setDesign] = useState(emptyDesign());

  const frame = weaponFrames[frameKey];
  const stats = useMemo(() => computeWeaponDesign(frameKey, design), [frameKey, design]);

  const onFrameChange = (e) => {
    setFrameKey(e.target.value);
    setDesign(emptyDesign());
  };

  const setLevel = (name, lvl) => {
    setDesign((d) => {
      const options = { ...d.options };
      if (lvl > 0) options[name] = lvl; else delete options[name];
      return { ...d, options };
    });
  };

  const buildSave = () => ({ version: 2, weaponName, frameKey, design, stats, finalCost: stats.finalCost });

  const handleSave = () => {
    if (!onSave || stats.errors.length) return;
    onSave(buildSave());
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify({ type: 'sr-custom-weapon', version: 2, design: buildSave() }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${weaponName}.srweapon.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (parsed.type !== 'sr-custom-weapon' || !parsed.design) return;
        const saved = parsed.design;
        if (saved.version === 2 && saved.design && weaponFrames[saved.frameKey]) {
          // Load it into the designer so it can be edited.
          setFrameKey(saved.frameKey);
          setWeaponName(saved.weaponName ?? 'Custom Weapon');
          setDesign({ ...emptyDesign(), ...saved.design });
        } else if (onSave) {
          // Older designs can't be edited here; keep them as saved.
          onSave(saved);
        }
      } catch {}
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const ammoLoadOptions = frame.AmmoLoading ?? [];
  const firingModeOptions = frame.FiringModes ?? [];
  const optionNames = Object.keys(frame.Options ?? {}).sort();

  return (
    <Box sx={{ p: 1 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
        <Typography variant="h5" sx={{ flexGrow: 1 }}>Weapon Designer</Typography>
        <Chip label="Cannon Companion pp. 72–84" size="small" color="warning" variant="outlined" />
        <Chip label={edition} size="small" color="info" variant="outlined" />
      </Box>

      <Grid container spacing={2}>
        <Grid item xs={12} md={8}>
          {/* 1. Frame */}
          <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
            <Typography variant="subtitle1" gutterBottom><strong>1. Choose Frame</strong></Typography>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth size="small">
                  <InputLabel shrink>Weapon Frame</InputLabel>
                  <Select value={frameKey} onChange={onFrameChange} label="Weapon Frame">
                    {Object.keys(weaponFrames).map((k) => <MenuItem key={k} value={k}>{k}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField size="small" fullWidth label="Weapon Name" value={weaponName} onChange={(e) => setWeaponName(e.target.value)} />
              </Grid>
            </Grid>
            <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Chip size="small" label={`Power ${frame.Power}`} />
              <Chip size="small" label={`${DAMAGE_LEVELS[frame['Damage Level']]} Damage`} />
              <Chip size="small" label={`Mode: ${frame.Mode.join('/')}`} />
              <Chip size="small" label={`Conceal ${frame.Concealability ?? '—'}`} />
              <Chip size="small" label={`${frame['Ammo Cap']} (${frame['Ammo Load']})`} />
              <Chip size="small" label={`FCU ${frame.FCU}`} />
              <Chip size="small" label={`Base DPV ${frame.DPV}`} color="primary" />
              {(frame.Mounts.length ? frame.Mounts : ['No']).map((m) => <Chip key={m} size="small" label={`${m} mount`} variant="outlined" />)}
            </Box>
          </Paper>

          {/* 2. Design options */}
          <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
            <Typography variant="subtitle1" gutterBottom>
              <strong>2. Design Options</strong>{' '}
              <Typography component="span" variant="caption" color="text.secondary">
                Each option once, except those bought in levels (CC p. 74)
              </Typography>
            </Typography>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 1.5 }}>
              {ammoLoadOptions.length > 0 && (
                <FormControl size="small" sx={{ minWidth: 220 }}>
                  <InputLabel shrink>Ammo Loading</InputLabel>
                  <Select
                    label="Ammo Loading"
                    value={design.ammoLoading ?? ''}
                    displayEmpty
                    onChange={(e) => setDesign((d) => ({ ...d, ammoLoading: e.target.value || null }))}
                  >
                    <MenuItem value="">Standard ({AMMO_LOAD_LABELS[frame['Ammo Load']]})</MenuItem>
                    {ammoLoadOptions.map((c) => (
                      <MenuItem key={c} value={c}>
                        {AMMO_LOAD_LABELS[c]}{c === 'belt' ? ' (in addition)' : ''} (DP {fmt(AMMO_LOADING[c].dp)})
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
              {firingModeOptions.length > 0 && (
                <FormControl size="small" sx={{ minWidth: 220 }}>
                  <InputLabel shrink>Firing Mode</InputLabel>
                  <Select
                    label="Firing Mode"
                    value={design.firingMode ?? ''}
                    displayEmpty
                    onChange={(e) => setDesign((d) => ({ ...d, firingMode: e.target.value || null }))}
                  >
                    <MenuItem value="">Standard ({frame.Mode.join('/')})</MenuItem>
                    {firingModeOptions.map((m) => <MenuItem key={m} value={m}>{m}</MenuItem>)}
                  </Select>
                </FormControl>
              )}
            </Box>
            {(ammoLoadOptions.length > 0 || firingModeOptions.length > 0) && (
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                Modes cost BF +{FIRING_MODE_COSTS.BF.dp}, FA +{FIRING_MODE_COSTS.FA.dp}, SA +{FIRING_MODE_COSTS.SA.dp}, SS {FIRING_MODE_COSTS.SS.dp} DP each; dropped modes are refunded.
                A new ammo loading method refunds the old one's points.
              </Typography>
            )}

            {optionNames.map((name) => {
              if (WeaponOptions[name]?.special === 'rounds') {
                const reason = (design.ammoRounds ?? 0) === 0 ? optionBlockReason(frame, design, name) : null;
                return (
                  <Box key={name} sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 0.5, opacity: reason ? 0.5 : 1 }}>
                    <TextField
                      size="small" type="number" sx={{ width: 104 }} label="Rounds"
                      disabled={!!reason}
                      inputProps={{ min: 0 }}
                      value={design.ammoRounds ?? 0}
                      onChange={(e) => setDesign((d) => ({ ...d, ammoRounds: Math.max(0, parseInt(e.target.value || '0', 10)) }))}
                    />
                    <Box>
                      <Typography variant="body2" component="span">{name}</Typography>{' '}
                      <Typography variant="caption" color="text.secondary">({WeaponOptions[name].note})</Typography>
                      {reason && <Typography variant="caption" color="warning.main" display="block">{reason}</Typography>}
                    </Box>
                  </Box>
                );
              }
              return (
                <OptionRow
                  key={name} frame={frame} design={design} name={name}
                  onSetLevel={setLevel}
                  onSetMetatype={(metatype) => setDesign((d) => ({ ...d, metatype }))}
                />
              );
            })}
          </Paper>

          {/* 3. Modifications */}
          <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
            <Typography variant="subtitle1" gutterBottom>
              <strong>3. Modifications</strong>{' '}
              <Typography component="span" variant="caption" color="text.secondary">
                Each once per gun; one item per mount; must fit the FCU (CC p. 80)
              </Typography>
            </Typography>

            <WeaponModsEditor
              frame={frame}
              design={design}
              onChangeMods={(mods) => setDesign((d) => ({ ...d, mods }))}
            />
          </Paper>
        </Grid>

        {/* Stats */}
        <Grid item xs={12} md={4}>
          <Paper variant="outlined" sx={{ p: 2, position: 'sticky', top: 8 }}>
            <Typography variant="subtitle1" gutterBottom><strong>Final Stats</strong></Typography>
            <Divider sx={{ mb: 1 }} />
            <StatDisplay label="Power" value={stats.power} />
            <StatDisplay label="Damage" value={DAMAGE_LEVELS[stats.damageLevel] ?? stats.damageLevel} />
            <StatDisplay label="Mode" value={stats.mode.join('/')} />
            <StatDisplay label="Concealability" value={stats.concealability ?? '—'} />
            <StatDisplay label="Weight" value={stats.weight} unit="kg" />
            <StatDisplay label="Ammo" value={`${stats.ammoCap} ${stats.ammoLoad}`} />
            <StatDisplay label="Recoil Comp." value={stats.rc} />
            <StatDisplay label="FCU remaining" value={`${stats.fcu} / ${frame.FCU}`} />
            <StatDisplay
              label="Mounts"
              value={stats.mounts.length
                ? stats.mounts.map((m) => `${m}: ${stats.mountUse[m] ?? 'free'}`).join(', ')
                : 'None'}
            />
            <Divider sx={{ my: 1 }} />
            <StatDisplay label="Design Point Value" value={stats.dp} />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 0.25 }}>
              <Typography variant="body2" color="text.secondary">Final Cost (DPV × 5)</Typography>
              <Typography variant="body2" fontWeight="bold" color="success.main">{stats.finalCost.toLocaleString()}¥</Typography>
            </Box>

            {stats.errors.length > 0 && (
              <Alert severity="error" sx={{ mt: 1.5, fontSize: '0.8rem' }}>
                {stats.errors.map((e, i) => <div key={i}>{e}</div>)}
              </Alert>
            )}

            {stats.notes.length > 0 && (
              <Box sx={{ mt: 1.5 }}>
                <Typography variant="caption" color="text.secondary">Notes</Typography>
                {stats.notes.map((n, i) => (
                  <Alert key={i} severity="info" sx={{ mt: 0.5, py: 0, fontSize: '0.75rem' }}>{n}</Alert>
                ))}
              </Box>
            )}

            <Button fullWidth variant="contained" startIcon={<SaveIcon />} sx={{ mt: 2 }} onClick={handleSave} disabled={!onSave || stats.errors.length > 0}>
              Save to Character
            </Button>
            <Button fullWidth variant="outlined" startIcon={<DownloadIcon />} sx={{ mt: 1 }} onClick={handleExport}>
              Export Design
            </Button>
            <Button fullWidth variant="outlined" startIcon={<UploadIcon />} sx={{ mt: 1 }} component="label">
              Import Design
              <input type="file" accept=".json,.srweapon.json" hidden onChange={handleImport} />
            </Button>
          </Paper>

          {stats.buildNotes.length > 0 && (
            <Paper variant="outlined" sx={{ p: 2, mt: 2 }}>
              <Typography variant="subtitle2" gutterBottom><strong>Build Sheet</strong></Typography>
              <Divider sx={{ mb: 1 }} />
              {stats.buildNotes.map((bn, i) => (
                <Box key={i} sx={{ mb: 1.5 }}>
                  <Typography variant="body2"><strong>{bn.name}</strong></Typography>
                  <Typography variant="caption" color="text.secondary" display="block">Skill: {bn.skill}</Typography>
                  <Typography variant="caption" color="text.secondary" display="block">Base time: {bn.time} h · TN {bn.tn} · Tools: {bn.tools}</Typography>
                </Box>
              ))}
            </Paper>
          )}
        </Grid>
      </Grid>
    </Box>
  );
}
