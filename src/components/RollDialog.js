import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, TextField, Typography, Box, Slider, FormControlLabel, Checkbox,
} from '@mui/material';
import CasinoIcon from '@mui/icons-material/Casino';
import { totalIncrementalCost } from '../utils/initiative';

const KARMA = 'Karma Pool';

// pools: [{ label, value, remaining, note }] from the Sheet's dice pools (see DiceContext).
// wound: { tn, note } injury modifier from the Sheet (SR3 p. 126), added to the TN unless unticked.
export default function RollDialog({ open, label, defaultPool, defaultTN = 4, pools = [], wound = null, onRoll, onClose }) {
  const [pool, setPool] = useState(defaultPool ?? 1);
  const [tn, setTN] = useState(defaultTN);
  const [poolDice, setPoolDice] = useState({});
  const [karmaDice, setKarmaDice] = useState(0);
  const [applyWound, setApplyWound] = useState(true);

  useEffect(() => {
    if (open) {
      setPool(defaultPool ?? 1);
      setTN(defaultTN);
      setPoolDice({});
      setKarmaDice(0);
      setApplyWound(true);
    }
  }, [open, defaultPool, defaultTN]);

  const base = Math.max(1, parseInt(pool) || 1);
  const turnPools = pools.filter((p) => p.label !== KARMA && p.value > 0);
  const karma = pools.find((p) => p.label === KARMA);
  const fromPools = Object.values(poolDice).reduce((a, b) => a + (parseInt(b) || 0), 0);
  // Karma dice: 1, then 2 more, then 3 more...; no more than the skill/Attribute dice (SR3 p. 246).
  const karmaCost = totalIncrementalCost(karmaDice);
  const maxKarmaDice = (() => {
    let k = 0;
    while (k < base && totalIncrementalCost(k + 1) <= (karma?.remaining ?? 0)) k += 1;
    return k;
  })();
  const total = base + fromPools + karmaDice;
  const woundTN = wound?.tn > 0 && applyWound ? wound.tn : 0;
  const finalTN = Math.max(2, (parseInt(tn) || 4) + woundTN);

  const handleRoll = () => {
    onRoll({
      label, pool: total, baseDice: base, tn: finalTN, woundTN,
      poolDice: Object.fromEntries(Object.entries(poolDice).map(([k, v]) => [k, parseInt(v) || 0]).filter(([, v]) => v > 0)),
      karmaCost,
    });
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ pb: 0 }}>{label}</DialogTitle>
      <DialogContent>
        <Box sx={{ mt: 2 }}>
          <Typography gutterBottom>Skill / Attribute dice: <strong>{base}</strong></Typography>
          <Slider
            value={base}
            min={1} max={20} step={1}
            onChange={(_, v) => setPool(v)}
            marks={[1,5,10,15,20].map(v=>({value:v,label:`${v}`}))}
          />
        </Box>
        <Box sx={{ mt: 3 }}>
          <Typography gutterBottom>Target Number: <strong>{tn}</strong></Typography>
          <Slider
            value={parseInt(tn) || 4}
            min={2} max={12} step={1}
            onChange={(_, v) => setTN(v)}
            marks={[2,4,6,8,10,12].map(v=>({value:v,label:`${v}`}))}
          />
        </Box>
        {wound?.tn > 0 && (
          <Box sx={{ mt: 1 }}>
            <FormControlLabel
              control={<Checkbox size="small" checked={applyWound} onChange={(e) => setApplyWound(e.target.checked)} />}
              label={<span>Wounds: +{wound.tn} TN <span style={{ color: '#777' }}>(rolling against {finalTN})</span></span>}
            />
            <Typography variant="caption" display="block" color="text.secondary">
              {wound.note} Untick for tests to resist or avoid damage (SR3 p. 126).
            </Typography>
          </Box>
        )}
        <Box sx={{ mt: 2, display: 'flex', gap: 2 }}>
          <TextField
            label="Dice" type="number" size="small"
            value={pool} onChange={(e) => setPool(e.target.value)}
            inputProps={{ min: 1, max: 30 }} sx={{ width: 90 }}
          />
          <TextField
            label="TN" type="number" size="small"
            value={tn} onChange={(e) => setTN(e.target.value)}
            inputProps={{ min: 2, max: 20 }} sx={{ width: 90 }}
          />
        </Box>

        {(turnPools.length > 0 || karma) && (
          <Box sx={{ mt: 3 }}>
            <Typography variant="subtitle2" gutterBottom>Add dice from pools</Typography>
            {turnPools.map((p) => (
              <Box key={p.label} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
                <TextField
                  type="number" size="small" sx={{ width: 80 }}
                  inputProps={{ min: 0, max: p.remaining, 'aria-label': `${p.label} dice` }}
                  value={poolDice[p.label] ?? 0}
                  disabled={p.remaining <= 0}
                  onChange={(e) => {
                    const v = Math.max(0, Math.min(p.remaining, parseInt(e.target.value) || 0));
                    setPoolDice((prev) => ({ ...prev, [p.label]: v }));
                  }}
                />
                <Typography variant="body2" title={p.note}>
                  {p.label} <span style={{ color: '#777' }}>({p.remaining} of {p.value} left)</span>
                </Typography>
              </Box>
            ))}
            {karma && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
                <TextField
                  type="number" size="small" sx={{ width: 80 }}
                  inputProps={{ min: 0, max: maxKarmaDice, 'aria-label': 'Karma dice' }}
                  value={karmaDice}
                  disabled={maxKarmaDice <= 0}
                  onChange={(e) => setKarmaDice(Math.max(0, Math.min(maxKarmaDice, parseInt(e.target.value) || 0)))}
                />
                <Typography variant="body2" title="Buying extra dice costs 1, then 2 more, then 3 more…; at most as many as your skill or Attribute dice (SR3 p. 246).">
                  Karma dice <span style={{ color: '#777' }}>(costs {karmaCost} of {karma.remaining} Karma Pool)</span>
                </Typography>
              </Box>
            )}
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          startIcon={<CasinoIcon />}
          onClick={handleRoll}
        >
          Roll {total}d6
        </Button>
      </DialogActions>
    </Dialog>
  );
}
