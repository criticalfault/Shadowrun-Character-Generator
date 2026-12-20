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
import AllBooks from '../data/Books.json';
import {
  isVisible, sortValue, bookCodeOf, buildImplantRows, implantRowName, ratingOptions,
  implantCategoryLabel, implantCell, implantMatches,
} from '../utils/implantCatalog';
import { parseAvailability, CHARGEN_MAX_AVAILABILITY } from '../utils/cyberware';

const PAGE = 150;

/**
 * Cyberware / bioware catalog, laid out like the Gear tab: category tree, one search box,
 * sortable table and a detail panel. Only items from books turned on for the character show.
 * The buying controls (grade, used, cultured, Add) come from the parent as children and act on
 * the item passed to onSelect(item, category).
 */
export default function ImplantCatalog({
  data, groups, columns, kind = 'cyberware', Edition = 'SR3', BooksFilter = [], chargen = false,
  selectedItem = null, onSelect, children, defaultCategory,
}) {
  const [category, setCategory] = useState(defaultCategory ?? groups[0].categories[0]);
  const [query, setQuery] = useState('');
  const [hideOverAvail, setHideOverAvail] = useState(true);
  const [sort, setSort] = useState({ column: 'Name', dir: 'asc' });
  const [shown, setShown] = useState(PAGE);
  const [selectedKey, setSelectedKey] = useState(null);
  const availFilterOn = Edition === 'SR3' && chargen && hideOverAvail;
  const noun = kind === 'bioware' ? 'bioware' : 'cyberware';

  const rowsByCategory = useMemo(() => {
    const out = {};
    Object.keys(data ?? {}).forEach((cat) => {
      const entries = (data[cat] ?? []).filter((item) => isVisible(item, { edition: Edition, booksFilter: BooksFilter, category: cat }));
      out[cat] = buildImplantRows(entries, cat);
    });
    return out;
  }, [data, Edition, BooksFilter]);

  const passesAvail = (row) => {
    if (!availFilterOn) return true;
    const a = parseAvailability(row.items[0].Availability);
    return a === null || a <= CHARGEN_MAX_AVAILABILITY;
  };

  const searching = query.trim().length >= 2;
  const visibleRows = useMemo(() => {
    const rows = searching
      ? Object.values(rowsByCategory).flat().filter((r) => implantMatches(r, query))
      : rowsByCategory[category] ?? [];
    return rows.filter(passesAvail);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rowsByCategory, searching, query, category, availFilterOn]);

  const cols = searching ? [{ key: 'Category', label: 'Category' }, ...columns] : columns;
  const cellValue = (row, key) => {
    if (key === 'Name') return implantRowName(row);
    if (key === 'Category') return implantCategoryLabel(row.category);
    return implantCell(row, key);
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
  }, [visibleRows, sort]);

  const allRows = useMemo(() => Object.values(rowsByCategory).flat(), [rowsByCategory]);
  const selectedRow = allRows.find((r) => r.key === selectedKey) ?? null;

  const choose = (cat) => { setCategory(cat); setQuery(''); setShown(PAGE); };
  const toggleSort = (column) => setSort((s) => ({ column, dir: s.column === column && s.dir === 'asc' ? 'desc' : 'asc' }));
  const pickRow = (row) => { setSelectedKey(row.key); onSelect?.(row.items[0], row.category); };
  const countFor = (cat) => (rowsByCategory[cat] ?? []).filter(passesAvail).length;

  return (
    <Box>
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', mb: 1.5 }}>
        <TextField
          size="small"
          label={`Search all ${noun}`}
          placeholder={kind === 'bioware' ? 'Muscle Toner' : 'Wired Reflexes'}
          value={query}
          onChange={(e) => { setQuery(e.target.value); setShown(PAGE); }}
          sx={{ flex: '1 1 320px' }}
          inputProps={{ 'aria-label': `Search all ${noun}` }}
        />
        {Edition === 'SR3' && chargen && (
          <Chip
            label={`Availability ${CHARGEN_MAX_AVAILABILITY} or less`}
            color={hideOverAvail ? 'primary' : 'default'}
            variant={hideOverAvail ? 'filled' : 'outlined'}
            onClick={() => setHideOverAvail((v) => !v)}
          />
        )}
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '210px minmax(0, 1fr)' }, gap: 1.5 }}>
        <Paper variant="outlined" sx={{ maxHeight: 460, overflowY: 'auto' }}>
          <List dense disablePadding aria-label={`${noun} categories`}>
            {groups.map((group) => {
              const cats = group.categories.filter((c) => data?.[c] && countFor(c) > 0);
              if (!cats.length) return null;
              return (
                <li key={group.name}>
                  <ul style={{ padding: 0 }}>
                    <ListSubheader sx={{ lineHeight: '32px' }}>{group.name}</ListSubheader>
                    {cats.map((cat) => (
                      <ListItemButton key={cat} selected={!searching && category === cat} onClick={() => choose(cat)} sx={{ pl: 2, py: 0.25 }}>
                        <ListItemText primary={implantCategoryLabel(cat)} />
                        <Typography variant="caption" sx={{ color: 'text.secondary', ml: 1 }}>{countFor(cat)}</Typography>
                      </ListItemButton>
                    ))}
                  </ul>
                </li>
              );
            })}
          </List>
        </Paper>

        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" sx={{ mb: 0.5, color: 'text.secondary' }}>
            {searching
              ? `${sortedRows.length} ${sortedRows.length === 1 ? 'result' : 'results'} for “${query.trim()}”`
              : `${implantCategoryLabel(category)}: ${sortedRows.length} items`}
          </Typography>
          <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 360 }}>
            <Table size="small" stickyHeader aria-label={`${noun} items`}>
              <TableHead>
                <TableRow>
                  {[{ key: 'Name', label: 'Name' }, ...cols].map((c) => (
                    <TableCell key={c.key} sortDirection={sort.column === c.key ? sort.dir : false}>
                      <TableSortLabel active={sort.column === c.key} direction={sort.column === c.key ? sort.dir : 'asc'} onClick={() => toggleSort(c.key)}>
                        {c.label}
                      </TableSortLabel>
                    </TableCell>
                  ))}
                  <TableCell>Book</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {sortedRows.slice(0, shown).map((row) => (
                  <TableRow key={row.key} hover selected={row.key === selectedKey} onClick={() => pickRow(row)} sx={{ cursor: 'pointer' }}>
                    {[{ key: 'Name' }, ...cols].map((c) => <TableCell key={c.key}>{cellValue(row, c.key)}</TableCell>)}
                    <TableCell>{row.items[0].BookPage ?? ''}</TableCell>
                  </TableRow>
                ))}
                {!sortedRows.length && (
                  <TableRow><TableCell colSpan={cols.length + 2}>
                    {searching ? `No ${noun} matches. Check the spelling, or turn on more books on the Identity tab.` : 'Nothing here from the books you have turned on.'}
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
          {selectedRow && selectedItem && (
            <ImplantDetail row={selectedRow} item={selectedItem} kind={kind} onSelect={onSelect}>
              {children}
            </ImplantDetail>
          )}
        </Box>
      </Box>
    </Box>
  );
}

function ImplantDetail({ row, item, kind, onSelect, children }) {
  const options = ratingOptions(row);
  const idx = Math.max(0, row.items.findIndex((i) => i.Name === item.Name && i.BookPage === item.BookPage));
  const book = AllBooks[bookCodeOf(item)];
  const page = String(item.BookPage ?? '').split('.')[1];
  const stats = [
    kind === 'bioware' ? ['Bio Index', item.BioIndex] : ['Essence', item.EssCost],
    ['Availability', item.Availability],
    ['Street Index', item.StreetIndex],
    ['Cost', item.Cost],
    ['Legality', item.LegalCode],
  ].filter(([, v]) => v !== undefined && v !== '');

  return (
    <Paper variant="outlined" sx={{ mt: 1.5, p: 1.5 }} data-testid="implant-detail">
      <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap' }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>{implantRowName(row)}</Typography>
        {options.length > 0 && (
          <TextField select size="small" label="Rating" value={idx}
            onChange={(e) => onSelect?.(row.items[Number(e.target.value)], row.category)}
            sx={{ minWidth: 110 }} inputProps={{ 'aria-label': 'Rating' }}>
            {options.map((label, i) => <MenuItem key={i} value={i}>{label}</MenuItem>)}
          </TextField>
        )}
      </Box>
      <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
        {stats.map(([k, v]) => `${k} ${v}`).join(' · ')}
      </Typography>
      {item.Notes && <Typography variant="body2" sx={{ mt: 0.5 }}>{item.Notes}</Typography>}
      <Typography variant="caption" sx={{ display: 'block', mt: 0.5, color: 'text.secondary' }}>
        {book ? `${book.name}${page ? `, p. ${parseInt(page, 10) || page}` : ''}` : item.BookPage}
      </Typography>
      <Box sx={{ mt: 1.5 }}>{children}</Box>
    </Paper>
  );
}
