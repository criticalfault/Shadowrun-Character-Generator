import { MenuItem } from '@mui/material';
import React, { useState } from 'react';
import FilteredMenuItem from './FilteredMenuItem';

import { isWrongEdition as wrongEdition } from '../utils/editions';
import SearchableSelect from './SearchableSelect';
import InputLabel from '@mui/material/InputLabel';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import FormControl from '@mui/material/FormControl';
import NativeSelect from '@mui/material/NativeSelect';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import WeaponModsModal, { applyWeaponMods } from './WeaponModsModal';
import LifestyleBuilderModal from './LifestyleBuilderModal';
import BuyAmmoModal from './BuyAmmoModal';
import { needsDescription, applyDescription, makeUid } from '../utils/chipware';
import GearCatalog from './GearCatalog';
import { gearLineCost, costNumber } from '../utils/gear';
import { bookCodeOf } from '../utils/gearCatalog';
import { useGearData } from '../utils/gearData';

// Gear data is loaded on demand (see utils/gearData.js): this wrapper waits
// for it, then renders the panel.
export default function GearPanel(props) {
  const { data, error } = useGearData(props.Edition);
  if (error) {
    return (
      <Box sx={{ p: 3 }} role="alert">
        Couldn't load the gear list. Check your connection, then reopen this tab.
      </Box>
    );
  }
  if (!data) return <Box sx={{ p: 3 }} aria-busy="true">Loading gear…</Box>;
  return <GearPanelLoaded {...props} GearData={data} />;
}

function GearPanelLoaded({ GearData, ...props }) {
  const tempCategories = Object.keys(GearData);
  const GearCategories = [...tempCategories].sort();
  const CalcTotalNuyenSpent = () =>{
      let TotalNuyen = 0;
      props.Gear.forEach(function(gear){
          TotalNuyen += gearLineCost(gear);
          // Firearm modifications (CC p. 80): DP × 8 nuyen
          if (gear.weaponMods?.length) TotalNuyen += applyWeaponMods(gear, gear.weaponMods).cost;
      });
      return TotalNuyen;
  }

  const [NewGear, setNewGear]           = useState();
  const [NewGearCost, setNewGearCost]   = useState();
  const [NewGearAmount, setNewGearAmount] = useState(1);
  const [NewGearIndex, setNewGearIndex] = useState(0);
  const [NewGearDesc, setNewGearDesc]   = useState('');
  const [NewGearCustomDesc, setNewGearCustomDesc] = useState('');
  const [SelectedGear, setSelectedGear] = useState(props.Gear);
  const [SelectedGearCategory, setSelectedGearCategory] = useState(GearCategories[0]);
  const [globalSearch, setGlobalSearch] = useState('');

  // Flat list of every item across all categories, with _category attached
  const flatGearList = GearCategories.flatMap(cat =>
    (GearData[cat]?.entries ?? []).map(item => ({ ...item, _category: cat }))
  );

    const getSortedEntries = () =>
      GearData[SelectedGearCategory].entries.slice().sort((a, b) => a.Name.localeCompare(b.Name));

    const handleGearCategoryChange = (event) => {
        setSelectedGearCategory(event.target.value);
        setNewGear(null);
        setNewGearIndex(0);
        setNewGearDesc('');
    }

    const handleGearChange = (event) => {
      const TempGear = globalSearch.length >= 2
        ? flatGearList[event.target.value]
        : getSortedEntries()[event.target.value];
      setNewGear(TempGear);
      setNewGearIndex(event.target.value);
      setNewGearCost(TempGear.Cost ?? TempGear['$Cost'] ?? '0');
      setNewGearAmount(1);
      setNewGearDesc(TempGear.Notes ?? '');
      setNewGearCustomDesc('');
      if (TempGear._category) setSelectedGearCategory(TempGear._category);
    }
  
    const handleAddGear = () => {
      if (NewGear) {
        if (needsDescription(NewGear.Name) && !NewGearCustomDesc.trim()) return;
        const gearToAdd = applyDescription(NewGear, NewGearCustomDesc);
        delete gearToAdd._category;
        // Keep the chip's own type (Active/Know/Lingua…) before Type becomes the category.
        if (NewGear.Type && NewGear.Type !== SelectedGearCategory) gearToAdd.ChipType = NewGear.Type;
        gearToAdd.uid = makeUid();
        gearToAdd.Type = SelectedGearCategory;
        gearToAdd.Amount = NewGearAmount;
        setSelectedGear(prevGear => [...prevGear, gearToAdd]);
        setNewGear('');
        setNewGearIndex('');
        setNewGearAmount(1);
        setNewGearCustomDesc('');
        props.onChangeGear([...SelectedGear, gearToAdd]);
      }
    }
  
    // Items already on the character from a book that is now turned off stay, with a tag.
    const offBookTag = (gear) => {
      const code = bookCodeOf(gear);
      return props.Edition === 'SR3' && code && !(props.BooksFilter ?? []).includes(code)
        ? <Chip size="small" variant="outlined" label="book turned off" sx={{ ml: 1 }} title={`${code} isn't turned on for this character`} />
        : null;
    };

    // Add from the catalog. "Add and modify" opens the firearm modifications for the new item.
    const handleCatalogAdd = (gearToAdd, { modify } = {}) => {
      const updated = [...SelectedGear, gearToAdd];
      setSelectedGear(updated);
      props.onChangeGear(updated);
      if (modify) setModifyingWeaponIndex(updated.length - 1);
    };

    const handleRemoveGear = (index) => {
      const editedGear = [...SelectedGear];
      editedGear.splice(index, 1);
      setSelectedGear(editedGear);
      props.onChangeGear([...editedGear]);
    };

    const [modifyingWeaponIndex, setModifyingWeaponIndex] = useState(null);
    const [lifestyleBuilderOpen, setLifestyleBuilderOpen] = useState(false);
    const [buyAmmoTarget, setBuyAmmoTarget] = useState(null);
    const ammoEntries = GearData['Ammunition']?.entries ?? [];
    const ssgEnabled = props.Edition === 'SR3';

    const handleLifestylePurchase = (gearEntry) => {
      const updated = [...SelectedGear, gearEntry];
      setSelectedGear(updated);
      props.onChangeGear(updated);
    };

    const handleSaveWeaponMods = (index, newMods, setup) => {
      const editedGear = SelectedGear.map((g, i) =>
        i === index ? { ...g, weaponMods: newMods, weaponModSetup: setup } : g
      );
      setSelectedGear(editedGear);
      props.onChangeGear(editedGear);
    };

    // Cyberdeck categories use VR2 or SR2 base rules exclusively — not both.
    // When VR2 is enabled, suppress SR2-base-tagged items in these categories.
    const deckCategories = ['Cyberdecks', 'Cyberdeck Other'];
    const vr2Active = props.BooksFilter?.includes('vr2');

    const renderGearItem = (gear, originalIndex) => {
      const bookCode = gear.BookPage?.split('.')[0];
      if (wrongEdition(bookCode, props.Edition)) return null;
      const inDeckCategory = deckCategories.includes(SelectedGearCategory);
      const suppressedByVr2 = inDeckCategory && vr2Active && bookCode === 'sr2';
      const allowed = !suppressedByVr2 &&
        (!gear.hasOwnProperty('BookPage') || props.BooksFilter.includes(bookCode));
      return (
        <FilteredMenuItem allowed={allowed} bookCode={bookCode} key={originalIndex} value={originalIndex}>{gear.Name}</FilteredMenuItem>
      );
    }

    return ( <>
    <Box sx={{ width: '250px' }}>
        Nuyen Spent: {new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(CalcTotalNuyenSpent())} 
    </Box>
    <br></br>

    {props.Edition === 'SR3' ? (
      <>
    <GearCatalog
      GearData={GearData}
      Edition={props.Edition}
      BooksFilter={props.BooksFilter}
      chargen={props.step !== 'finalized'}
      enforceAvailability={props.EnforceAvailability !== false}
      onAdd={handleCatalogAdd}
      onBuyAmmo={(item) => setBuyAmmoTarget(item)}
    />
      </>
    ) : (
      <>
    <TextField
      label="Search all gear"
      placeholder="Type to search across all categories..."
      value={globalSearch}
      onChange={(e) => { setGlobalSearch(e.target.value); setNewGear(null); setNewGearIndex(0); }}
      size="small"
      style={{ width: '400px', marginBottom: '12px' }}
    />

    {globalSearch.length >= 2 ? (
      <SearchableSelect
        items={flatGearList}
        value={NewGearIndex}
        onChange={handleGearChange}
        label="All Gear"
        filterText={globalSearch}
        getLabel={(item) => `${item.Name} (${item._category})`}
        renderItem={(item, originalIndex) => {
          const bookCode = item.BookPage?.split('.')[0];
          if (wrongEdition(bookCode, props.Edition)) return null;
          const suppressedByVr2 = deckCategories.includes(item._category) && vr2Active && bookCode === 'sr2';
          const allowed = !suppressedByVr2 && (!item.BookPage || props.BooksFilter.includes(bookCode));
          return (
            <FilteredMenuItem allowed={allowed} bookCode={bookCode} key={originalIndex} value={originalIndex}>
              {item.Name} <span style={{ opacity: 0.55, fontSize: '0.8em' }}>({item._category})</span>
            </FilteredMenuItem>
          );
        }}
        style={{ minWidth: 650 }}
      />
    ) : (
      <>
        <Box sx={{ width: '250px' }}>
          <FormControl style={{ width: '200px' }}>
            <InputLabel id="gear-label" shrink>Gear Categories</InputLabel>
            <NativeSelect
              id="gear-dropdown"
              value={SelectedGearCategory}
              onChange={handleGearCategoryChange}>
              {GearCategories.map(catName => (
                <option key={catName} value={catName}>{catName}</option>
              ))}
            </NativeSelect>
          </FormControl>
        </Box><br />
        {SelectedGearCategory && (
          <SearchableSelect
            items={getSortedEntries()}
            value={NewGearIndex}
            onChange={handleGearChange}
            label={SelectedGearCategory}
            renderItem={renderGearItem}
            style={{ minWidth: 650 }}
          />
        )}
      </>
    )}
    {NewGear && (
        <>
            <TextField style={{'width':'100px', 'marginRight':'20px'}}
            id="power-cost-input"
            disabled={true}
            label="Cost"
            type="number"
            value={NewGearCost}
            />
            <TextField style={{'width':'100px', 'marginRight':'20px'}}
            id="power-cost-input"
            label="Amount"
            type="number"
            value={NewGearAmount}
            onChange={(event) => setNewGearAmount(event.target.value)}
            />
            {needsDescription(NewGear.Name) && (
              <TextField style={{'width':'260px', 'marginRight':'20px'}}
              id="gear-custom-desc-input"
              label="Description (required)"
              placeholder="e.g. Shotguns"
              helperText="Added after the name, e.g. the skill this soft covers"
              autoFocus
              value={NewGearCustomDesc}
              onChange={(event) => setNewGearCustomDesc(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') handleAddGear(); }}
              />
            )}
            <Button variant="contained" color="primary" onClick={handleAddGear}
              disabled={needsDescription(NewGear.Name) && !NewGearCustomDesc.trim()}>
            Add Gear
            </Button>
            <div>Notes:{NewGearDesc}</div>
            {NewGear.Ammunition !== undefined && (
              <Box sx={{ mt: 1, p: 1, border: '1px solid #444', borderRadius: 1, maxWidth: 500, fontSize: '0.85em' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.5 }}>
                  <strong>Weapon Info</strong>
                  <Button size="small" variant="outlined" onClick={() => setBuyAmmoTarget(NewGear)}>
                    Buy Ammo
                  </Button>
                </Box>
                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px 16px' }}>
                  {NewGear.Concealability && <span>Conceal: {NewGear.Concealability}</span>}
                  {NewGear.Mode && <span>Mode: {NewGear.Mode}</span>}
                  {NewGear.Damage && <span>Damage: {NewGear.Damage}</span>}
                  <span>Ammunition: <strong>{NewGear.Ammunition}</strong></span>
                  {NewGear.Accessories && NewGear.Accessories !== 'None' && <span>Accessories: {NewGear.Accessories}</span>}
                  {NewGear.BookPage && <span>Source: {NewGear.BookPage}</span>}
                </Box>
              </Box>
            )}
        </>
    )}
      </>
    )}

    {ssgEnabled && (
      <div style={{ margin: '12px 0' }}>
        <Button
          variant="outlined"
          color="secondary"
          onClick={() => setLifestyleBuilderOpen(true)}
        >
          Build Custom Lifestyle (SSG)
        </Button>
        <span style={{ marginLeft: 10, fontSize: '0.8em', color: '#999' }}>
          Sprawl Survival Guide detailed lifestyle system
        </span>
      </div>
    )}

    <LifestyleBuilderModal
      open={lifestyleBuilderOpen}
      onClose={() => setLifestyleBuilderOpen(false)}
      onPurchase={handleLifestylePurchase}
    />

    <br></br><br></br>
    <h3>Armor</h3>
    <TableContainer component={Paper}>
        <Table sx={{ minWidth: 650 }} size="small" aria-label="a dense table">
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell align="right">Ballistic</TableCell>
              <TableCell align="right">Impact</TableCell>
              <TableCell align="right">Cost</TableCell>
              <TableCell align="right">Book.Page</TableCell>
              <TableCell align="right">Availability</TableCell>
              <TableCell align="right">Notes</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {
              props.Gear.map(
                (gear, index) => {
                  if(!gear.hasOwnProperty('Ballistic')){
                    return;
                  }
                  return(
                  <TableRow key={index}>
                    <TableCell component="th" scope="row">
                      {gear.Name}
                      {gear.Amount !== 0?`  x${gear.Amount}`:''}{offBookTag(gear)}
                    </TableCell>
                    <TableCell align="right">{gear.Ballistic}</TableCell>
                    <TableCell align="right">{gear.Impact}</TableCell>
                    <TableCell align="right">
                      {new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(costNumber(gear.Cost))}
                      {gear.Amount !== 0 && gear.Amount !== 1 ?`  [${new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(gearLineCost(gear))}]`:''}
                    </TableCell>
                    <TableCell align="right">{gear.BookPage}</TableCell>
                    <TableCell align="right">{gear.Availability}</TableCell>
                    <TableCell align="right">{gear.Notes}</TableCell>
                    <TableCell align="right">
                        <Button color="secondary" onClick={() => handleRemoveGear(index)}>Remove</Button>
                    </TableCell>
                  </TableRow>
                  )
                }
              )
            }
          </TableBody>
        </Table>
      </TableContainer>
    <h3>Weapons</h3>
    <TableContainer component={Paper}>
        <Table sx={{ minWidth: 650 }} size="small" aria-label="weapons table">
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell align="right">Conceal</TableCell>
              <TableCell align="right">Mode</TableCell>
              <TableCell align="right">Damage</TableCell>
              <TableCell align="right">RC</TableCell>
              <TableCell align="right">Ammunition</TableCell>
              <TableCell align="right">Availability</TableCell>
              <TableCell align="right">Cost</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {SelectedGear.map((gear, index) => {
              if(!gear.hasOwnProperty('Damage')){
                return null;
              }
              const weaponMods = gear.weaponMods ?? [];
              const modified = applyWeaponMods(gear, weaponMods);
              const baseConceal = parseInt(gear.Concealability ?? 0);
              const hasMods = weaponMods.length > 0;
              return(
              <TableRow key={index}>
                <TableCell component="th" scope="row">
                  {gear.Name}{gear.Amount !== 0 ? `  x${gear.Amount}` : ''}{offBookTag(gear)}
                  {hasMods && (
                    <Chip label={`${weaponMods.length} mod${weaponMods.length > 1 ? 's' : ''}`}
                      size="small" color="primary" sx={{ ml: 1, fontSize: '0.7rem' }} />
                  )}
                </TableCell>
                <TableCell align="right">
                  {modified.conceal !== baseConceal
                    ? <><s style={{opacity:0.5}}>{baseConceal}</s> <strong style={{color: modified.conceal > baseConceal ? '#4caf50' : '#f44336'}}>{modified.conceal}</strong></>
                    : baseConceal}
                </TableCell>
                <TableCell align="right">
                  {modified.mode !== (gear.Mode ?? '')
                    ? <><s style={{opacity:0.5}}>{gear.Mode}</s> <strong style={{color:'#4caf50'}}>{modified.mode}</strong></>
                    : gear.Mode ?? '—'}
                </TableCell>
                <TableCell align="right">
                  {modified.damage !== (gear.Damage ?? '')
                    ? <><s style={{opacity:0.5}}>{gear.Damage}</s> <strong style={{color:'#f44336'}}>{modified.damage}</strong></>
                    : gear.Damage}
                </TableCell>
                <TableCell align="right">
                  {modified.recoilComp > 0
                    ? <strong style={{color:'#4caf50'}}>+{modified.recoilComp}</strong>
                    : '—'}
                </TableCell>
                <TableCell align="right">{gear.Ammunition||'N/A'}</TableCell>
                <TableCell align="right">{gear.Availability}</TableCell>
                <TableCell align="right">
                    {new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(costNumber(gear.Cost))}
                </TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    {props.Edition === 'SR3' && (
                      <Button size="small" onClick={() => setModifyingWeaponIndex(index)} sx={{ mr: 0.5 }}>
                        {hasMods ? 'Mods' : 'Modify'}
                      </Button>
                    )}
                    {gear.Ammunition && (
                      <Button size="small" onClick={() => setBuyAmmoTarget(gear)} sx={{ mr: 0.5 }}>
                        Buy Ammo
                      </Button>
                    )}
                    <Button color="secondary" size="small" onClick={() => handleRemoveGear(index)}>Remove</Button>
                </TableCell>
              </TableRow>
            )})}
          </TableBody>
        </Table>
      </TableContainer>

    <WeaponModsModal
      open={modifyingWeaponIndex !== null}
      weapon={modifyingWeaponIndex !== null ? SelectedGear[modifyingWeaponIndex] : null}
      weaponIndex={modifyingWeaponIndex}
      onClose={() => setModifyingWeaponIndex(null)}
      onSave={handleSaveWeaponMods}
    />
    <BuyAmmoModal
      open={!!buyAmmoTarget}
      onClose={() => setBuyAmmoTarget(null)}
      weapon={buyAmmoTarget}
      ammoEntries={ammoEntries}
      booksFilter={props.BooksFilter}
      onPurchase={(ammoItem) => {
        const updated = [...SelectedGear, ammoItem];
        setSelectedGear(updated);
        props.onChangeGear(updated);
      }}
    />
    <h3>Gear</h3>
    <TableContainer component={Paper}>
        <Table sx={{ minWidth: 650 }} size="small" aria-label="a dense table">
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell align="right">Rating</TableCell>
              <TableCell align="right">Cost</TableCell>
              <TableCell align="right">Book.Page</TableCell>
              <TableCell align="right">Availability</TableCell>
              <TableCell align="right">Notes</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {props.Gear.map((gear, index) => {
              if(gear.hasOwnProperty('Damage') || gear.hasOwnProperty('Ballistic')){
                return;
              }
              return (
              <TableRow key={index}>
                <TableCell component="th" scope="row"> {gear.Name}
                      {gear.Amount !== 0?`  x${gear.Amount}`:''}{offBookTag(gear)}</TableCell>
                <TableCell align="right">{gear.Rating??'N/A'}</TableCell>
                <TableCell align="right"> 
                    {new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(costNumber(gear.Cost))}
                    {gear.Amount !== 0 && gear.Amount !== 1 ?`  [${new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(gearLineCost(gear))}]`:''}
                </TableCell>
                <TableCell align="right">{gear.BookPage}</TableCell>
                <TableCell align="right">{gear.Availability}</TableCell>
                <TableCell align="right">{gear.Notes}</TableCell>
                <TableCell align="right">
                    <Button color="secondary" onClick={() => handleRemoveGear(index)}>Remove</Button>
                </TableCell>
              </TableRow>
            )})}
          </TableBody>
        </Table>
      </TableContainer>
    </>)

}