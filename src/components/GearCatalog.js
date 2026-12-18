import React, { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import Chip from '@mui/material/Chip';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import ListSubheader from '@mui/material/ListSubheader';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import Paper from '@mui/material/Paper';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import AllBooks from '../data/Books.json';
import {
  GEAR_GROUPS, categoryLabel, firearmClass, FIREARM_CLASS_ORDER, isVisible, buildRows, rowName,
  rowRatings, columnsFor, columnLabel, MIXED_COLUMNS, sortValue, matchesSearch, bookCodeOf,
} from '../utils/gearCatalog';
import { parseGearCost, gearUnitCost, gearAddProblems } from '../utils/gear';
import { parseAvailability, CHARGEN_MAX_AVAILABILITY } from '../utils/cyberware';
import { needsDescription, applyDescription, makeUid } from '../utils/chipware';

const PAGE = 150;
const yen = (v) => new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(v);

/**
 * Gear catalog browser: a category tree, one search box, a sortable table and a detail panel.
 * Only items from books that are turned on for the character are shown.
 *
 * Props: GearData, Edition, BooksFilter, chargen, enforceAvailability,
 *        onAdd(gearEntry, { modify }) and onBuyAmmo(item).
 */
export default function GearCatalog({
  GearData, Edition = 'SR3', BooksFilter = [], chargen = false, enforceAvailability = true, onAdd, onBuyAmmo,
}) {
  const [selection, setSelection] = useState({ category: 'Firearms', subclass: 'Heavy pistols' });
  const [query, setQuery] = useState('');
  const [hideOverAvail, setHideOverAvail] = useState(true);
  const [sort, setSort] = useState({ column: 'Name', dir: 'asc' });
  const [shown, setShown] = useState(PAGE);
  const [selectedKey, setSelectedKey] = useState(null);

  const isSR3 = Edition === 'SR3';
  const availFilterOn = isSR3 && chargen && hideOverAvail;
  const vr2Active = (BooksFilter ?? []).includes('vr2');

  // Every visible row, by category
  const rowsByCategory = useMemo(() => {
    const out = {};
    Object.keys(GearData ?? {}).forEach((cat) => {
      const entries = (GearData[cat]?.entries ?? []).filter((item) =>
        isVisible(item, { edition: Edition, booksFilter: BooksFilter, vr2Active, category: cat }));
      out[cat] = buildRows(entries, cat);
    });
    return out;
  }, [GearData, Edition, BooksFilter, vr2Active]);

  const passesAvail = (row) => {
    if (!availFilterOn) return true;
    const a = parseAvailability(row.items[0].Availability);
    return a === null || a <= CHARGEN_MAX_AVAILABILITY || /^\s*[+x×]/.test(String(row.items[0].Availability ?? ''));
  };

  const searching = query.trim().length >= 2;
  const visibleRows = useMemo(() => {
    let rows;
    if (searching) {
      rows = Object.values(rowsByCategory).flat().filter((r) => matchesSearch(r, query));
    } else {
      rows = rowsByCategory[selection.category] ?? [];
      if (selection.category === 'Firearms' && selection.subclass) {
        rows = rows.filter((r) => firearmClass(r.items[0]) === selection.subclass);
      }
    }
    return rows.filter(passesAvail);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rowsByCategory, searching, query, selection, availFilterOn]);

  const columns = searching ? MIXED_COLUMNS : columnsFor(GearData?.[selection.category]);
  const cellValue = (row, col) => {
    if (col === 'Name') return rowName(row);
    if (col === 'Category') return categoryLabel(row.category);
    if (col === 'Rating' && row.items.length > 1) {
      const r = rowRatings(row);
      return `${r[0]}–${r[r.length - 1]}`;
    }
    if (col === 'Cost' && row.items.length > 1) {
      return `${row.items[0].Cost} – ${row.items[row.items.length - 1].Cost}`;
    }
    return row.items[0][col] ?? '';
  };

  const sortedRows = useMemo(() => {
    const dir = sort.dir === 'asc' ? 1 : -1;
    return [...visibleRows].sort((a, b) => {
      const va = sortValue(cellValue(a, sort.column));
      const vb = sortValue(cellValue(b, sort.column));
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir;
      if (typeof va === 'number') return -1 * dir;
      if (typeof vb === 'number') return 1 * dir;
      return String(va).localeCompare(String(vb)) * dir;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleRows, sort, searching, selection]);

  const selectedRow = sortedRows.find((r) => r.key === selectedKey)
    ?? Object.values(rowsByCategory).flat().find((r) => r.key === selectedKey) ?? null;

  const choose = (sel) => { setSelection(sel); setQuery(''); setShown(PAGE); setSelectedKey(null); };
  const toggleSort = (column) => setSort((s) => ({ column, dir: s.column === column && s.dir === 'asc' ? 'desc' : 'asc' }));

  const countFor = (cat, subclass) => {
    const rows = (rowsByCategory[cat] ?? []).filter(passesAvail);
    return subclass ? rows.filter((r) => firearmClass(r.items[0]) === subclass).length : rows.length;
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', mb: 1.5 }}>
        <TextField
          size="small"
          label="Search all gear"
          placeholder="Ares Predator"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setShown(PAGE); setSelectedKey(null); }}
          sx={{ flex: '1 1 320px' }}
          inputProps={{ 'aria-label': 'Search all gear' }}
        />
        {isSR3 && chargen && (
          <Chip
            label={`Availability ${CHARGEN_MAX_AVAILABILITY} or less`}
            color={hideOverAvail ? 'primary' : 'default'}
            variant={hideOverAvail ? 'filled' : 'outlined'}
            onClick={() => setHideOverAvail((v) => !v)}
          />
        )}
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '230px minmax(0, 1fr)' }, gap: 1.5 }}>
        <Paper variant="outlined" sx={{ maxHeight: 560, overflowY: 'auto' }}>
          <List dense disablePadding aria-label="Gear categories">
            {GEAR_GROUPS.map((group) => {
              const cats = group.categories.filter((c) => GearData?.[c] && countFor(c) > 0);
              if (!cats.length) return null;
              return (
                <li key={group.name}>
                  <ul style={{ padding: 0 }}>
                    <ListSubheader sx={{ lineHeight: '32px' }}>{group.name}</ListSubheader>
                    {cats.map((cat) => (
                      <React.Fragment key={cat}>
                        <ListItemButton
                          selected={!searching && selection.category === cat && !selection.subclass}
                          onClick={() => choose({ category: cat, subclass: null })}
                          sx={{ pl: 2, py: 0.25 }}
                        >
                          <ListItemText primary={categoryLabel(cat)} />
                          <Typography variant="caption" sx={{ color: 'text.secondary', ml: 1 }}>{countFor(cat)}</Typography>
                        </ListItemButton>
                        {cat === 'Firearms' && selection.category === 'Firearms' && FIREARM_CLASS_ORDER.map((sub) => {
                          const n = countFor('Firearms', sub);
                          if (!n) return null;
                          return (
                            <ListItemButton
                              key={sub}
                              selected={!searching && selection.subclass === sub}
                              onClick={() => choose({ category: 'Firearms', subclass: sub })}
                              sx={{ pl: 4, py: 0.25 }}
                            >
                              <ListItemText primary={sub} />
                              <Typography variant="caption" sx={{ color: 'text.secondary', ml: 1 }}>{n}</Typography>
                            </ListItemButton>
                          );
                        })}
                      </React.Fragment>
                    ))}
                  </ul>
                </li>
              );
            })}
          </List>
        </Paper>

        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" sx={{ mb: 0.5, color: 'text.secondary' }}>
            {searching ? `${sortedRows.length} ${sortedRows.length === 1 ? 'result' : 'results'} for “${query.trim()}”` : `${selection.subclass ?? categoryLabel(selection.category)}: ${sortedRows.length} items`}
          </Typography>
          <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 420 }}>
            <Table size="small" stickyHeader aria-label="Gear items">
              <TableHead>
                <TableRow>
                  {['Name', ...columns, 'Book'].map((col) => (
                    <TableCell key={col} sortDirection={sort.column === col ? sort.dir : false}>
                      {col === 'Book' ? 'Book' : (
                        <TableSortLabel active={sort.column === col} direction={sort.column === col ? sort.dir : 'asc'} onClick={() => toggleSort(col)}>
                          {columnLabel(col)}
                        </TableSortLabel>
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {sortedRows.slice(0, shown).map((row) => (
                  <TableRow
                    key={row.key}
                    hover
                    selected={row.key === selectedKey}
                    onClick={() => setSelectedKey(row.key)}
                    sx={{ cursor: 'pointer' }}
                  >
                    {['Name', ...columns].map((col) => <TableCell key={col}>{cellValue(row, col)}</TableCell>)}
                    <TableCell>{row.items[0].BookPage ?? ''}</TableCell>
                  </TableRow>
                ))}
                {!sortedRows.length && (
                  <TableRow><TableCell colSpan={columns.length + 2}>
                    {searching ? 'No gear matches. Check the spelling, or turn on more books on the Identity tab.' : 'Nothing here from the books you have turned on.'}
                  </TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
          {sortedRows.length > shown && (
            <Button size="small" onClick={() => setShown((n) => n + PAGE)} sx={{ mt: 0.5 }}>
              Show {Math.min(PAGE, sortedRows.length - shown)} more
            </Button>
          )}
          {selectedRow && (
            <GearDetail
              key={selectedRow.key}
              row={selectedRow}
              Edition={Edition}
              chargen={chargen}
              enforceAvailability={enforceAvailability}
              onAdd={onAdd}
              onBuyAmmo={onBuyAmmo}
            />
          )}
        </Box>
      </Box>
    </Box>
  );
}

const DETAIL_SKIP = new Set(['Name', 'Notes', 'BookPage', '', 'Book.Page']);

export function GearDetail({ row, Edition, chargen, enforceAvailability, onAdd, onBuyAmmo }) {
  const ratings = rowRatings(row);
  const [ratingIdx, setRatingIdx] = useState(0);
  const item = row.items[Math.min(ratingIdx, row.items.length - 1)];
  const parsed = parseGearCost(item.Cost ?? item['$Cost']);
  const [formulaRating, setFormulaRating] = useState('');
  const [manualCost, setManualCost] = useState(parsed.kind === 'range' ? String(parsed.min) : '');
  const [amount, setAmount] = useState(1);
  const [desc, setDesc] = useState('');
  const [error, setError] = useState('');

  const unitCost = gearUnitCost(item, { rating: formulaRating, manualCost });
  const book = AllBooks[bookCodeOf(item)];
  const isFirearm = row.category === 'Firearms';

  const add = (modify = false) => {
    if (needsDescription(item.Name) && !desc.trim()) { setError('Enter a description first.'); return; }
    const qty = parseInt(amount, 10);
    if (!Number.isFinite(qty) || qty < 1) { setError('Enter a quantity of 1 or more.'); return; }
    const problems = gearAddProblems(item, {
      chargen, enforceAvailability, edition: Edition, unitCost,
      rating: parsed.kind === 'formula' ? formulaRating : null,
    });
    if (problems.length) { setError(problems.join(' ')); return; }
    const entry = applyDescription(item, desc);
    if (item.Type && item.Type !== row.category) entry.ChipType = item.Type;
    entry.uid = makeUid();
    entry.Type = row.category;
    entry.Amount = qty;
    entry.Cost = String(unitCost);
    if (parsed.kind === 'formula') { entry.Rating = String(formulaRating); entry.CostFormula = parsed.text; }
    if (parsed.kind === 'range' || parsed.kind === 'manual') entry.CostEntered = true;
    setError('');
    onAdd?.(entry, { modify });
  };

  const stats = Object.entries(item).filter(([k, v]) => !DETAIL_SKIP.has(k) && v !== '' && v !== undefined && typeof v !== 'object');

  return (
    <Paper variant="outlined" sx={{ mt: 1.5, p: 1.5 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>{rowName(row)}{ratings.length ? ` [${ratings[ratingIdx]}]` : ''}</Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {stats.map(([k, v]) => `${columnLabel(k)} ${v}`).join(' · ')}
      </Typography>
      {item.Notes && <Typography variant="body2" sx={{ mt: 0.5 }}>{item.Notes}</Typography>}
      <Typography variant="caption" sx={{ display: 'block', mt: 0.5, color: 'text.secondary' }}>
        {book ? `${book.name}, p. ${String(item.BookPage).split('.')[1] ?? '?'}` : item.BookPage}
      </Typography>

      <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap', mt: 1.5 }}>
        {ratings.length > 0 && (
          <TextField select size="small" label="Rating" value={ratingIdx} onChange={(e) => { setRatingIdx(Number(e.target.value)); setError(''); }} sx={{ width: 100 }}>
            {ratings.map((r, i) => <MenuItem key={i} value={i}>{r}</MenuItem>)}
          </TextField>
        )}
        {parsed.kind === 'formula' && (
          <TextField size="small" type="number" label={parsed.label} value={formulaRating}
            onChange={(e) => { setFormulaRating(e.target.value); setError(''); }}
            helperText={parsed.text} sx={{ width: 140 }} inputProps={{ min: 0 }} />
        )}
        {(parsed.kind === 'range' || parsed.kind === 'manual') && (
          <TextField size="small" type="number" label="Cost (¥)" value={manualCost}
            onChange={(e) => { setManualCost(e.target.value); setError(''); }}
            helperText={parsed.kind === 'range' ? `${parsed.min}–${parsed.max}` : `Book: ${parsed.text || 'no price'}`}
            sx={{ width: 150 }} inputProps={{ min: 0 }} />
        )}
        {parsed.kind === 'addon' && (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>Added to the cost of the item it goes on</Typography>
        )}
        <TextField size="small" type="number" label="Qty" value={amount}
          onChange={(e) => { setAmount(e.target.value); setError(''); }} sx={{ width: 80 }} inputProps={{ min: 1 }} />
        {needsDescription(item.Name) && (
          <TextField size="small" label="Description" placeholder="Shotguns" value={desc}
            onChange={(e) => { setDesc(e.target.value); setError(''); }}
            helperText="Added after the name, e.g. the skill this covers" sx={{ width: 240 }} />
        )}
        <Typography variant="body2">{unitCost === null ? '—' : yen(unitCost * (parseInt(amount, 10) || 0))}</Typography>
        <Button variant="contained" onClick={() => add(false)}>Add to character</Button>
        {isFirearm && <Button variant="outlined" onClick={() => add(true)}>Add and modify</Button>}
        {item.Ammunition !== undefined && onBuyAmmo && <Button variant="text" onClick={() => onBuyAmmo(item)}>Buy ammo</Button>}
      </Box>
      {error && <Alert severity="warning" sx={{ mt: 1 }}>{error}</Alert>}
    </Paper>
  );
}
