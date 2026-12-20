import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import DiceStylePrompt from '../components/DiceStylePrompt';
import RollDialog from '../components/RollDialog';
import DiceResultOverlay from '../components/DiceResultOverlay';
import { getDicePreference, setDicePreference, isMobile } from '../hooks/useDicePreference';
import { initDiceBox, clearDiceBox } from './diceBoxManager';
import { extractValues, rollSimple, rerollFailures, rollInitiative as rollInit } from './rollSR';

const DiceContext = createContext(null);
const KARMA = 'Karma Pool';

export function DiceProvider({ children }) {
  const [promptOpen, setPromptOpen] = useState(false);
  const [rollDialog, setRollDialog] = useState(null); // { label, pool, tn }
  const [result, setResult] = useState(null);
  const [rolling, setRolling] = useState(false);
  const [pendingOpts, setPendingOpts] = useState(null);

  // Dice pools registered by the Sheet: [{ label, value, refresh: 'turn' | 'scene', note }].
  // Spent dice are kept here for the session; pools refresh per Combat Turn (SR3 p. 43), the Karma Pool when
  // the gamemaster says: roughly every scene, often once per game session (SR3 p. 246).
  const [pools, setPools] = useState([]);
  const [spent, setSpent] = useState({});
  const handlersRef = useRef({});

  // Injury modifier from the Sheet's Condition Monitor, after damage compensators etc.: { tn, note }.
  // Offered in the roll window, since it applies to nearly all Success Tests (SR3 p. 126).
  const [wound, setWoundState] = useState(null);
  const setWound = useCallback((w) => {
    setWoundState((prev) => (JSON.stringify(prev) === JSON.stringify(w ?? null) ? prev : w ?? null));
  }, []);

  const registerPools = useCallback((list, handlers = {}) => {
    handlersRef.current = handlers;
    setPools((prev) => (JSON.stringify(prev) === JSON.stringify(list ?? []) ? prev : list ?? []));
  }, []);
  const remaining = useCallback(
    (label) => Math.max(0, (pools.find((p) => p.label === label)?.value ?? 0) - (spent[label] ?? 0)),
    [pools, spent]
  );
  const spend = useCallback((label, count) => {
    if (!count) return;
    setSpent((prev) => ({ ...prev, [label]: (prev[label] ?? 0) + count }));
  }, []);
  const refreshPools = useCallback((kind = 'turn') => {
    setSpent((prev) => {
      const next = { ...prev };
      pools.filter((p) => (p.refresh ?? 'turn') === kind).forEach((p) => { delete next[p.label]; });
      return next;
    });
  }, [pools]);

  const executeRoll = useCallback(async ({ label, pool, tn, baseDice, woundTN = 0 }) => {
    const pref = getDicePreference();
    const use3d = pref === '3d' && !isMobile();
    setRolling(true);
    setResult(null);
    const extra = { label, pool, baseDice: baseDice ?? pool, woundTN, rerolls: 0, oopsAvoided: false, boughtSuccesses: 0 };

    if (use3d) {
      try {
        const box = await initDiceBox('dice-box-container');
        clearDiceBox();

        // Initial roll — build a dice[] array tracking accumulated totals
        const initialResults = await box.roll(`${pool}d6`);
        const initialValues = extractValues(initialResults);
        const dice = initialValues.map((v) => ({ initial: v, total: v }));

        // Rule of 6: for dice showing 6, add more physical dice and accumulate
        let sixIndices = dice.map((_, i) => i).filter((i) => dice[i].total % 6 === 0);
        while (sixIndices.length > 0) {
          const rerollResults = await box.add(`${sixIndices.length}d6`);
          const rerollValues = extractValues(rerollResults);
          sixIndices.forEach((dieIdx, i) => { dice[dieIdx].total += rerollValues[i]; });
          sixIndices = sixIndices.filter((_, i) => rerollValues[i] === 6);
        }

        const successes = dice.filter((d) => d.total >= tn).length;
        const allOnes = dice.every((d) => d.initial === 1);
        setResult({ dice, successes, allOnes, tn, ...extra });
      } catch {
        setResult({ ...rollSimple(pool, tn), ...extra });
      }
    } else {
      await new Promise((r) => setTimeout(r, 400));
      setResult({ ...rollSimple(pool, tn), ...extra });
    }
    setRolling(false);
  }, []);

  // openRoll — called by sheet/panel components. opts: { label, pool, tn }
  const openRoll = useCallback((opts) => { setRollDialog(opts); }, []);

  // Initiative: Reaction + dice, no Rule of Six; wound modifiers subtract (SR3 pp. 42, 102, 126).
  const rollInitiative = useCallback(({ label, reaction, dice, modifier = 0 }) => {
    setResult({ mode: 'initiative', label, ...rollInit(reaction, dice, modifier) });
  }, []);

  const handleRollConfirm = useCallback((opts) => {
    setRollDialog(null);
    Object.entries(opts.poolDice ?? {}).forEach(([label, count]) => spend(label, count));
    if (opts.karmaCost) spend(KARMA, opts.karmaCost);
    const rollOpts = { label: opts.label, pool: opts.pool, tn: opts.tn, baseDice: opts.baseDice, woundTN: opts.woundTN ?? 0 };
    const pref = getDicePreference();
    if (pref === null && !isMobile()) {
      setPendingOpts(rollOpts);
      setPromptOpen(true);
    } else {
      executeRoll(rollOpts);
    }
  }, [executeRoll, spend]);

  const handlePromptChoose = useCallback((choice) => {
    if (choice !== null) setDicePreference(choice);
    setPromptOpen(false);
    if (pendingOpts) {
      setPendingOpts(null);
      executeRoll(pendingOpts);
    }
  }, [pendingOpts, executeRoll]);

  // ── Karma Pool on a finished roll (SR3 p. 246) ──────────────────────
  const karmaLeft = remaining(KARMA);
  const karmaActions = {
    available: pools.some((p) => p.label === KARMA),
    karmaLeft,
    rerollCost: (result?.rerolls ?? 0) + 1,
    reroll: () => {
      if (!result || result.mode === 'initiative') return;
      const cost = result.rerolls + 1;
      if (karmaLeft < cost || result.allOnes) return;
      spend(KARMA, cost);
      setResult((r) => ({ ...r, ...rerollFailures(r.dice, r.tn), rerolls: r.rerolls + 1 }));
    },
    avoidOops: () => {
      if (!result?.allOnes || result.oopsAvoided || karmaLeft < 1) return;
      spend(KARMA, 1);
      setResult((r) => ({ ...r, oopsAvoided: true }));
    },
    buySuccess: () => {
      if (!result || result.successes < 1 || karmaLeft < 1) return;
      spend(KARMA, 1);
      handlersRef.current.onBurnKarma?.(1); // burned Karma Pool is gone for good
      setResult((r) => ({ ...r, successes: r.successes + 1, boughtSuccesses: r.boughtSuccesses + 1 }));
    },
  };

  const poolStatus = pools.map((p) => ({ ...p, remaining: remaining(p.label) }));

  return (
    <DiceContext.Provider value={{ openRoll, rollInitiative, registerPools, refreshPools, pools: poolStatus, setWound }}>
      {children}

      {/* 3D canvas overlay — always in DOM when 3d pref active, zero-size until roll */}
      <div
        id="dice-box-container"
        style={{
          position: 'fixed', top: 0, left: 0,
          width: '100vw', height: '100vh',
          pointerEvents: rolling ? 'auto' : 'none',
          zIndex: 1500,
        }}
      />

      <DiceStylePrompt open={promptOpen} onChoose={handlePromptChoose} />

      <RollDialog
        open={!!rollDialog}
        label={rollDialog?.label ?? ''}
        defaultPool={rollDialog?.pool}
        defaultTN={rollDialog?.tn ?? 4}
        pools={poolStatus}
        wound={rollDialog?.noWound ? null : wound}
        onRoll={handleRollConfirm}
        onClose={() => setRollDialog(null)}
      />

      <DiceResultOverlay
        result={result}
        rolling={rolling}
        karma={karmaActions}
        onClose={() => { setResult(null); clearDiceBox(); }}
      />
    </DiceContext.Provider>
  );
}

export function useDice() {
  return useContext(DiceContext);
}
