import React, { useState, isValidElement, cloneElement } from 'react';
import TextField from '@mui/material/TextField';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Box from '@mui/material/Box';
import ListSubheader from '@mui/material/ListSubheader';

/**
 * A Select with a live text filter above it.
 *
 * Props:
 *   items        - pre-sorted array of objects to display
 *   value        - currently selected index (into `items`)
 *   onChange     - called with a synthetic {target:{value: originalIndex}} event
 *   label        - Select label
 *   getLabel     - fn(item) => string used for filtering (defaults to item.Name ?? item.name)
 *   renderItem   - fn(item, originalIndex) => MenuItem element
 *   style        - passed to FormControl (e.g. { minWidth: 650 })
 *   getGroup     - optional fn(item) => group name; items must be pre-sorted by group.
 *                  A sticky header is shown above the first visible item of each group.
 *   filterText   - optional search text controlled by the parent; when given, the
 *                  built-in filter box is hidden and this text filters the list.
 *
 * Each rendered item's `value` is set to its position in the filtered list, so
 * renderItem may pass any value — selection always maps back to the right item.
 */
export default function SearchableSelect({
  items,
  value,
  onChange,
  label,
  getLabel,
  renderItem,
  style,
  getGroup,
  filterText,
}) {
  const [ownFilter, setFilter] = useState('');
  const controlled = filterText !== undefined;
  const filter = controlled ? filterText : ownFilter;

  const resolveLabel = getLabel ?? ((item) => item.Name ?? item.name ?? '');
  const defaultRenderItem = (item, originalIndex, filteredIdx) => (
    <MenuItem key={filteredIdx} value={filteredIdx}>{resolveLabel(item)}</MenuItem>
  );
  const resolvedRenderItem = renderItem ?? defaultRenderItem;

  const safeItems = items ?? [];
  const filteredItems = safeItems
    .map((item, originalIndex) => ({ item, originalIndex }))
    .filter(({ item }) => {
      if (!filter.trim()) return true;
      return resolveLabel(item).toLowerCase().includes(filter.toLowerCase());
    });

  const handleFilterChange = (e) => {
    setFilter(e.target.value);
  };

  const handleSelectChange = (e) => {
    onChange({ target: { value: filteredItems[e.target.value]?.originalIndex ?? e.target.value } });
  };

  // Find the filtered position of the current value so Select highlights correctly.
  const filteredIndex = filteredItems.findIndex((f) => f.originalIndex === value);

  // Render menu items, inserting a group header before the first visible item of each group.
  const menuChildren = [];
  let lastGroup;
  filteredItems.forEach(({ item, originalIndex }, filteredIdx) => {
    const rendered = resolvedRenderItem(item, originalIndex, filteredIdx);
    if (!rendered) return;
    // The Select maps values back through filteredItems, so the value must be the filtered position.
    const el = isValidElement(rendered) ? cloneElement(rendered, { value: filteredIdx }) : rendered;
    if (getGroup) {
      const group = getGroup(item);
      if (group !== lastGroup) {
        menuChildren.push(<ListSubheader key={`group-${group}`}>{group}</ListSubheader>);
        lastGroup = group;
      }
    }
    menuChildren.push(el);
  });

  return (
    <>
      {!controlled && (
        <TextField
          size="small"
          style={{ width: style?.minWidth ?? 400, marginBottom: 8, display: 'block' }}
          label={`Filter ${label}`}
          value={filter}
          onChange={handleFilterChange}
          placeholder="Type to search..."
        />
      )}
      <Box sx={{ fontSize: '0.8rem', color: '#aaa', marginBottom: '6px' }}>
        {filteredItems.length} / {safeItems.length} item{safeItems.length !== 1 ? 's' : ''}
      </Box>
      <FormControl style={style}>
        <InputLabel shrink>{label}</InputLabel>
        <Select
          value={filteredIndex >= 0 ? filteredIndex : ''}
          onChange={handleSelectChange}
        >
          {menuChildren}
        </Select>
      </FormControl>
    </>
  );
}
