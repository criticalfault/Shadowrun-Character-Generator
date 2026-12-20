import React, { useState, useEffect } from 'react';
import { needsDescription, applyDescription, makeUid } from '../utils/chipware';
import FilteredMenuItem from './FilteredMenuItem';

import { isWrongEdition as wrongEdition } from '../utils/editions';
import SearchableSelect from './SearchableSelect';
import BiowareEffects from './BiowareEffects';
import ImplantCatalog from './ImplantCatalog';
import { CYBER_GROUPS, BIO_GROUPS, CYBER_COLUMNS, BIO_COLUMNS } from '../utils/implantCatalog';
import { MAX_BIO_INDEX } from '../utils/bioware';
import { parseMods } from '../utils/attributeMods';
import { calcBioIndex, calcEssenceSpent } from '../utils/essence';
import { culturedAllowed, usedBiowareAllowed, biowareAvailability, biowareAvailabilityText, biowareAddProblems, CULTURED_COST_MULTIPLIER, CULTURED_INDEX_MULTIPLIER, USED_BIOWARE_COST_MULTIPLIER, USED_BIOWARE_STRESS } from '../utils/bioware';
import { CYBERWARE_GRADES, usedAllowed, gradeCost, gradeEssence, gradeAvailability, cyberwareAddProblems, CHARGEN_MAX_AVAILABILITY } from '../utils/cyberware';
import Checkbox from '@mui/material/Checkbox';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import FormControl from '@mui/material/FormControl';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormLabel from '@mui/material/FormLabel';
import LinearProgress from '@mui/material/LinearProgress';
import NativeSelect from '@mui/material/NativeSelect';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import Box from '@mui/material/Box';

// Pre-import all edition data so Vite can bundle them (no runtime require)
const allCyberware = import.meta.glob('../data/*/Cyberware.json', { eager: true });
const allBioware = import.meta.glob('../data/*/Bioware.json', { eager: true });

export default function CyberwarePanel(props) {
    
  // Data props are only for tests (Jest can't run import.meta.glob).
  const CyberwareData = props.CyberwareData ?? allCyberware[`../data/${props.Edition}/Cyberware.json`]?.default ?? {};
  const BiowareData = props.BiowareData ?? allBioware[`../data/${props.Edition}/Bioware.json`]?.default ?? {};
  // Cybereyes and cyberears: .5 Essence of accessories free (SR3 p. 299).
  const CalcEssenceSpent = () => calcEssenceSpent(props.Cyberware).toFixed(2);
  const CalcTotalNuyenSpent = () =>{
    let TotalNuyen = 0;
    props.Cyberware.forEach(function(cyber){
      TotalNuyen += parseInt(cyber.Cost);
    });
    return TotalNuyen;
  }

  const CalcBioIndexSpent = () =>{
    let BioIndex = 0;
    props.Bioware.forEach(function(bio){
      BioIndex += parseFloat(bio.BioIndex);
    });
    return BioIndex.toFixed(2);
  }

  
  const [EssencePointsSpent, setEssencePointsSpent]               = useState(CalcEssenceSpent());
  const [BodyIndexPointsSpent, setBodyIndexPointsSpent]           = useState(CalcBioIndexSpent());
  const [SelectedCyberwareCategory, setSelectedCyberwareCategory] = useState('BODYWARE');
  
  const [NewCyberware, setNewCyberware]           = useState();
  const [NewCyberwareCost, setNewCyberwareCost]   = useState();
  const [NewCyberwareGrade, setNewCyberwareGrade]   = useState('standard');
  const [NewCyberwareUsed, setNewCyberwareUsed]     = useState(false);
  const [CyberwareError, setCyberwareError]         = useState('');
  // SR3 character creation: only standard and alphaware (SR3 p. 61, M&M p. 45),
  // and Availability no higher than 8 unless the GM has turned that off (SR3 p. 60).
  const isSR3 = props.Edition === 'SR3';
  const inChargen = props.step !== 'finalized';
  const gradeAllowed = (grade) => !(isSR3 && inChargen && !CYBERWARE_GRADES[grade].chargen);
  const enforceAvailability = props.EnforceAvailability !== false;
  const [NewCyberwareIndex, setNewCyberwareIndex] = useState(-1);
  const [NewCyberwareDesc, setNewCyberwareDesc]   = useState('');
  const [NewCyberwareCustomDesc, setNewCyberwareCustomDesc] = useState('');
  const [selectedCyberware, setSelectedCyberware] = useState(props.Cyberware);
  const [TotalCyberwareCost, setTotalCyberwareCost] = useState(CalcTotalNuyenSpent());
  const CyberwareCategories = ['BODYWARE','COMMUNICATIONS','CYBERWEAPONS','EARS','EYES','HEADWEAR','CYBERLIMBS','CYBERLIMB MODS','FEET','HANDS','MATRIXWARE','RIGGER','SENSEWARE','NANOWARE','VARIOUS'];
  const handleCyberwareCategoryChange = (event) => {
      setSelectedCyberwareCategory(event.target.value);
  }
  const handleCyberwareChange = (event) => {
    if(CyberwareData[SelectedCyberwareCategory] !== undefined){
      const TempCyber = CyberwareData[SelectedCyberwareCategory][event.target.value];
      setNewCyberware(TempCyber);
      setNewCyberwareIndex(event.target.value)
      setNewCyberwareGrade('standard');
      setNewCyberwareUsed(false);
      setCyberwareError('');
      setNewCyberwareCost(TempCyber.Cost);
      setNewCyberwareDesc(TempCyber.Notes)
      setNewCyberwareCustomDesc('');
    }else{
      // Hmm, its missing? what should we do?
    }
  }

  // Catalog (SR3): pick an item from any category.
  const selectCyberware = (item, category) => {
    setSelectedCyberwareCategory(category);
    setNewCyberware(item);
    setNewCyberwareIndex(-1);
    setNewCyberwareGrade('standard');
    setNewCyberwareUsed(false);
    setCyberwareError('');
    setNewCyberwareCost(item.Cost);
    setNewCyberwareDesc(item.Notes);
    setNewCyberwareCustomDesc('');
  };

  const handleAddCyberware = () => {
      if (NewCyberware) {
        if (needsDescription(NewCyberware.Name) && !NewCyberwareCustomDesc.trim()) return;
        const cyberToAdd = applyDescription(NewCyberware, NewCyberwareCustomDesc);
        const used = NewCyberwareUsed && usedAllowed(NewCyberwareGrade);
        cyberToAdd.uid = makeUid();
        cyberToAdd.Cost = gradeCost(NewCyberware.Cost, NewCyberwareGrade, used);
        cyberToAdd.EssCost = gradeEssence(NewCyberware.EssCost, NewCyberwareGrade);
        cyberToAdd.Grade = NewCyberwareGrade;
        if (used) cyberToAdd.Used = true;
        cyberToAdd.Type = SelectedCyberwareCategory;
        const problems = cyberwareAddProblems(cyberToAdd, selectedCyberware, {
          baseEssence: parseFloat(props.Essence) || 6,
          chargen: inChargen,
          enforceAvailability,
          grade: NewCyberwareGrade,
          edition: props.Edition,
          powers: props.Powers,
        });
        if (problems.length) {
          setCyberwareError(`Can't add ${cyberToAdd.Name}: ${problems.join(' ')}`);
          return;
        }
        setCyberwareError('');
        setSelectedCyberware(prevCyberware => [...prevCyberware, cyberToAdd]);
        setNewCyberware('');
        setNewCyberwareIndex(-1);
        setNewCyberwareCustomDesc('');
        props.onChangeCyberware([...selectedCyberware, cyberToAdd]);
      }
  }

  const handleRemoveCyberware = (index) => {
    const editedCyberware = [...selectedCyberware];
    let RemovedCyberware = editedCyberware.splice(index, 1);
    setSelectedCyberware(editedCyberware);
    props.onChangeCyberware([...editedCyberware]);
  };
  
  const [NewBioware, setNewBioware]                           = useState();
  const [NewBiowareCost, setNewBiowareCost]                   = useState();
  const [NewBiowareIndex, setNewBiowareIndex]                 = useState(-1);
  const [NewBiowareDesc, setNewBiowareDesc]                   = useState('');
  const [SelectedBioware, setSelectedBioware]                 = useState(props.Bioware);
  const [BiowareSelectedCategory, setBiowareSelectedCategory] = useState('STANDARD');
  const [NewBiowareGrade, setNewBiowareGrade]                 = useState('standard');
  const BiowareCategories = ['STANDARD','CULTURED','COSMETIC','NANOWARE','GENETECH']
  const handleBiowareCategoryChange = (event) => {
      setBiowareSelectedCategory(event.target.value);
      setNewBioware(null);
      setNewBiowareIndex(0);
      setNewBiowareGrade('standard');    setNewBiowareUsed(false);
      setBiowareError('');
  }
  const convertModsToAttributes = (mods) => parseMods(mods);

const handleCyberOrBioChange = (event) => {
  try{
    let cyberAttributeBonuses = {'Body':0,'Quickness':0,'Strength':0,'Charisma':0,'Willpower':0,'Intelligence':0,'Reaction':0,'Initative':0};
    let cyberModsTotals = [];
    let bioModsTotals = [];
    selectedCyberware.forEach(function(cyber){
      if(cyber.Mods !== ''){
        cyberModsTotals.push(cyber.Mods)
      }
    });
    cyberModsTotals.forEach(function(mod){
      let AttributesToMod = convertModsToAttributes(mod.split(','));
      for(let i=0; i<AttributesToMod.length; i++){
          if(!cyberAttributeBonuses.hasOwnProperty(Object.keys(AttributesToMod[i])[0])){
              cyberAttributeBonuses[Object.keys(AttributesToMod[i])[0]] = 0;
          }
          cyberAttributeBonuses[Object.keys(AttributesToMod[i])[0]] += parseInt(Object.values(AttributesToMod[i])[0]);
        }
    });
    SelectedBioware.forEach(function(cyber){
      if(cyber.Mods !== ''){
        bioModsTotals.push(cyber.Mods)
      }
    });
    bioModsTotals.forEach(function(mod){
      let AttributesToMod = convertModsToAttributes(mod.split(','));
      for(let i=0; i<AttributesToMod.length; i++){
          if(!cyberAttributeBonuses.hasOwnProperty(Object.keys(AttributesToMod[i])[0])){
              cyberAttributeBonuses[Object.keys(AttributesToMod[i])[0]] = 0;
          }
          cyberAttributeBonuses[Object.keys(AttributesToMod[i])[0]] += parseInt(Object.values(AttributesToMod[i])[0]);
        }
    });
    props.onChangeCyberAttributes(cyberAttributeBonuses);
  }catch(err){
    console.log(err);
    alert("We have hit a fatal error. Please try again later. This has been reported to the developer.");
  }

}

  const selectBioware = (item, category) => {
    setBiowareSelectedCategory(category);
    setNewBioware(item);
    setNewBiowareIndex(-1);
    setNewBiowareCost(item.Cost);
    setNewBiowareDesc(item.Notes);
    setNewBiowareGrade('standard');
    setNewBiowareUsed(false);
    setBiowareError('');
  };

  const handleBiowareChange = (event) => {
      const TempCyber = BiowareData[BiowareSelectedCategory][event.target.value];
      setNewBioware(TempCyber);
      setNewBiowareIndex(event.target.value)
      setNewBiowareCost(TempCyber.Cost);
      setNewBiowareDesc(TempCyber.Notes)
      setNewBiowareGrade('standard');
      setNewBiowareUsed(false);
      setBiowareError('');
  }

  // Grades and used bioware (M&M p. 77)
  const [NewBiowareUsed, setNewBiowareUsed] = useState(false);
  const biowareCulturedEligible = Boolean(BiowareSelectedCategory) && culturedAllowed(NewBioware, BiowareSelectedCategory);
  const biowareUsedEligible = Boolean(BiowareSelectedCategory) && usedBiowareAllowed(BiowareSelectedCategory, NewBiowareGrade);

  const biowareCostFor = (base) => {
    let cost = parseFloat(base) || 0;
    if (biowareCulturedEligible && NewBiowareGrade === 'cultured') cost *= CULTURED_COST_MULTIPLIER;
    if (biowareUsedEligible && NewBiowareUsed) cost *= USED_BIOWARE_COST_MULTIPLIER;
    return Math.round(cost);
  };

  const biowareDisplayCost = () => (NewBiowareCost ? biowareCostFor(NewBiowareCost) : 0);

  const biowareDisplayBioIndex = () => {
    if (!NewBioware?.BioIndex) return '—';
    const base = parseFloat(NewBioware.BioIndex);
    const val = biowareCulturedEligible && NewBiowareGrade === 'cultured' ? base * CULTURED_INDEX_MULTIPLIER : base;
    return val.toFixed(2);
  };

  const biowareDisplayAvailability = () => {
    if (!NewBioware) return '';
    const grade = biowareCulturedEligible ? NewBiowareGrade : 'standard';
    return biowareAvailabilityText(NewBioware.Availability, grade);
  };

  const [BiowareError, setBiowareError] = useState('');

  const handleAddBioware = () => {
      if (NewBioware) {
        const bioToAdd = {...NewBioware, Category: BiowareSelectedCategory};
        const grade = biowareCulturedEligible && NewBiowareGrade === 'cultured' ? 'cultured' : 'standard';
        const problems = biowareAddProblems(NewBioware, {
          bioware: SelectedBioware,
          cyberware: props.Cyberware,
          chargen: isSR3 && inChargen,
          enforceAvailability,
          grade,
          unaugmentedBody: props.UnaugmentedBody ?? null,
          edition: props.Edition,
        });
        if (problems.length) {
          setBiowareError(`Can't add ${NewBioware.Name}: ${problems.join(' ')}`);
          return;
        }
        if (grade === 'cultured') {
          bioToAdd.BioIndex = (parseFloat(NewBioware.BioIndex) * CULTURED_INDEX_MULTIPLIER).toFixed(2);
          bioToAdd.Grade = 'cultured';
        }
        const avail = biowareDisplayAvailability();
        if (avail) bioToAdd.Availability = avail;
        if (biowareUsedEligible && NewBiowareUsed) {
          // 1 permanent Stress point that can't be removed (M&M p. 77)
          bioToAdd.Used = true;
          bioToAdd.StressPoints = Math.max(parseInt(bioToAdd.StressPoints, 10) || 0, USED_BIOWARE_STRESS);
        }
        bioToAdd.Cost = String(biowareCostFor(NewBioware.Cost));
        // Maximum Bioware (Man & Machine p. 77): a Bio Index over 9 is fatal
        const newBioIndex = calcBioIndex([...SelectedBioware, bioToAdd]);
        if (newBioIndex > MAX_BIO_INDEX) {
          setBiowareError(`Can't add ${bioToAdd.Name}: Bio Index would be ${newBioIndex}, over the maximum of ${MAX_BIO_INDEX} (the character would die).`);
          return;
        }
        setBiowareError('');
        setSelectedBioware(prevBioware => [...prevBioware, bioToAdd]);
        setNewBioware(null);
        setNewBiowareIndex(-1);
        setNewBiowareGrade('standard');
        setNewBiowareUsed(false);
        props.onChangeBioware([...SelectedBioware, bioToAdd]);
      }
  }

  const handleRemoveBioware = (index) => {
      const editedBioware = [...SelectedBioware];
      editedBioware.splice(index, 1);
      setSelectedBioware(editedBioware);
      props.onChangeBioware([...editedBioware]);
  };

  const handleChangeGrade = (event) => {
    const grade = event.target.value;
    setNewCyberwareGrade(grade);
    if (!usedAllowed(grade)) setNewCyberwareUsed(false);
    setCyberwareError('');
  };

  useEffect(function(){
    setEssencePointsSpent(CalcEssenceSpent());
    setBodyIndexPointsSpent(CalcBioIndexSpent());
    setTotalCyberwareCost(CalcTotalNuyenSpent());
    handleCyberOrBioChange();
  },[selectedCyberware,SelectedBioware]);

    
    return (<>
        <h3>Cyberware</h3>
        <Box sx={{ width: '250px' }}>Essence Points {parseFloat(props.Essence-EssencePointsSpent).toFixed(2)}/6
            <LinearProgress variant="determinate" value={(parseFloat(props.Essence-EssencePointsSpent))/6*100} />
        </Box>
        <Box sx={{ width: '250px' }}>
        Cyberware Cost: {TotalCyberwareCost}
        </Box>
        <br></br>
        {isSR3 ? (
          <ImplantCatalog
            data={CyberwareData} groups={CYBER_GROUPS} columns={CYBER_COLUMNS} kind="cyberware"
            Edition={props.Edition} BooksFilter={props.BooksFilter} chargen={inChargen}
            selectedItem={NewCyberware || null} onSelect={selectCyberware} defaultCategory="BODYWARE"
          >
            {NewCyberware && (
              <>
        <FormControl>
          <FormLabel id="grade-radio-buttons-group-label">Grade</FormLabel>
          <RadioGroup
            aria-labelledby="grade-radio-buttons-group-label"
            defaultValue="standard"
            name="cyberware-grade-radio-buttons" row
          >
            {Object.entries(CYBERWARE_GRADES).map(([grade, g]) => (
              <FormControlLabel key={grade} value={grade} label={g.label}
                disabled={!gradeAllowed(grade)}
                control={<Radio onChange={handleChangeGrade} checked={NewCyberwareGrade === grade} />} />
            ))}
            <FormControlLabel label="Used (cost x .5)"
              disabled={!usedAllowed(NewCyberwareGrade)}
              control={<Checkbox checked={NewCyberwareUsed && usedAllowed(NewCyberwareGrade)} onChange={(e) => setNewCyberwareUsed(e.target.checked)} />} />
          </RadioGroup>
          {isSR3 && inChargen && (
            <div style={{ fontSize: '0.85em', color: '#666' }}>
              Beta- and deltaware aren't available at character creation (SR3 p. 61, M&M p. 45).
              {' '}Used cyberware comes with 1D3 permanent Stress Points (M&M p. 45).
              {enforceAvailability
                ? ` Availability limit: ${CHARGEN_MAX_AVAILABILITY} (SR3 p. 60; change on the Identity tab).`
                : ' Availability limit: off (Identity tab).'}
            </div>
          )}
        </FormControl>
                <Box sx={{ mt: 1 }}>
            <TextField style={{'width':'120px', 'marginRight':'20px'}}
            id="power-cost-input"
            disabled={true}
            label="Cost"
            type="number"
            value={gradeCost(NewCyberwareCost, NewCyberwareGrade, NewCyberwareUsed)}
            />
            <TextField style={{'width':'110px', 'marginRight':'20px'}}
            id="cyber-essence-display"
            disabled={true}
            label="Essence"
            value={gradeEssence(NewCyberware.EssCost, NewCyberwareGrade).toFixed(2)}
            />
            <TextField style={{'width':'120px', 'marginRight':'20px'}}
            id="cyber-availability-display"
            disabled={true}
            label="Availability"
            value={gradeAvailability(NewCyberware.Availability, NewCyberwareGrade) ?? NewCyberware.Availability}
            />
            {needsDescription(NewCyberware.Name) && (
              <TextField style={{'width':'260px', 'marginRight':'20px'}}
              id="cyber-custom-desc-input"
              label="Description (required)"
              helperText="Added after the name"
              autoFocus
              value={NewCyberwareCustomDesc}
              onChange={(event) => setNewCyberwareCustomDesc(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') handleAddCyberware(); }}
              />
            )}
            <Button variant="contained" color="primary" onClick={handleAddCyberware}
              disabled={needsDescription(NewCyberware.Name) && !NewCyberwareCustomDesc.trim()}>
            Add Cyberware
            </Button>
                </Box>
                {CyberwareError && <Box sx={{ color: '#a00', fontWeight: 700, mt: 1 }}>{CyberwareError}</Box>}
              </>
            )}
          </ImplantCatalog>
        ) : (
        <>
        <FormControl style={{'width':'200px', "display":"inline-block"}}>
          <InputLabel  id="cyberware-label" shrink>Cyberware Categories</InputLabel>
          <NativeSelect
            id="cyberware-dropdown"
            value={SelectedCyberwareCategory}
            onChange={handleCyberwareCategoryChange}>
            {CyberwareCategories.map(catName => (
              <option key={catName} value={catName}>{catName}</option>
            ))}
          </NativeSelect>
        </FormControl>
      <br></br>
      <br></br>
    {SelectedCyberwareCategory && (
      <>
        <SearchableSelect
          items={CyberwareData[SelectedCyberwareCategory] ?? []}
          value={NewCyberwareIndex}
          onChange={handleCyberwareChange}
          label={SelectedCyberwareCategory}
          renderItem={(cyber, i) => {
            const bookCode = cyber.BookPage.split('.')[0];
            if (wrongEdition(bookCode, props.Edition)) return null;
            return (
              <FilteredMenuItem
                allowed={props.BooksFilter.includes(bookCode)}
                bookCode={bookCode}
                key={i} value={i}
              >
                {cyber.Name} - Essence Cost: {cyber.EssCost}
              </FilteredMenuItem>
            );
          }}
          style={{ minWidth: 650 }}
        />
        <br/><br/>
        <FormControl>
          <FormLabel id="grade-radio-buttons-group-label">Grade</FormLabel>
          <RadioGroup
            aria-labelledby="grade-radio-buttons-group-label"
            defaultValue="standard"
            name="cyberware-grade-radio-buttons" row
          >
            {Object.entries(CYBERWARE_GRADES).map(([grade, g]) => (
              <FormControlLabel key={grade} value={grade} label={g.label}
                disabled={!gradeAllowed(grade)}
                control={<Radio onChange={handleChangeGrade} checked={NewCyberwareGrade === grade} />} />
            ))}
            <FormControlLabel label="Used (cost x .5)"
              disabled={!usedAllowed(NewCyberwareGrade)}
              control={<Checkbox checked={NewCyberwareUsed && usedAllowed(NewCyberwareGrade)} onChange={(e) => setNewCyberwareUsed(e.target.checked)} />} />
          </RadioGroup>
          {isSR3 && inChargen && (
            <div style={{ fontSize: '0.85em', color: '#666' }}>
              Beta- and deltaware aren't available at character creation (SR3 p. 61, M&M p. 45).
              {' '}Used cyberware comes with 1D3 permanent Stress Points (M&M p. 45).
              {enforceAvailability
                ? ` Availability limit: ${CHARGEN_MAX_AVAILABILITY} (SR3 p. 60; change on the Identity tab).`
                : ' Availability limit: off (Identity tab).'}
            </div>
          )}
        </FormControl>
        </>
        )}
        {NewCyberware && (
        <>
            <TextField style={{'width':'120px', 'marginRight':'20px'}}
            id="power-cost-input"
            disabled={true}
            label="Cost"
            type="number"
            value={gradeCost(NewCyberwareCost, NewCyberwareGrade, NewCyberwareUsed)}
            />
            <TextField style={{'width':'110px', 'marginRight':'20px'}}
            id="cyber-essence-display"
            disabled={true}
            label="Essence"
            value={gradeEssence(NewCyberware.EssCost, NewCyberwareGrade).toFixed(2)}
            />
            <TextField style={{'width':'120px', 'marginRight':'20px'}}
            id="cyber-availability-display"
            disabled={true}
            label="Availability"
            value={gradeAvailability(NewCyberware.Availability, NewCyberwareGrade) ?? NewCyberware.Availability}
            />
            {needsDescription(NewCyberware.Name) && (
              <TextField style={{'width':'260px', 'marginRight':'20px'}}
              id="cyber-custom-desc-input"
              label="Description (required)"
              helperText="Added after the name"
              autoFocus
              value={NewCyberwareCustomDesc}
              onChange={(event) => setNewCyberwareCustomDesc(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') handleAddCyberware(); }}
              />
            )}
            <Button variant="contained" color="primary" onClick={handleAddCyberware}
              disabled={needsDescription(NewCyberware.Name) && !NewCyberwareCustomDesc.trim()}>
            Add Cyberware
            </Button>
            <div>Notes:{NewCyberwareDesc}</div>
        </>
        )}
        </>
        )}
        {!isSR3 && CyberwareError && <Box sx={{ color: '#a00', fontWeight: 700, mt: 1 }}>{CyberwareError}</Box>}
        <br></br><br></br>
        <h4>Cyberware</h4>
        <TableContainer component={Paper}>
          <Table sx={{ minWidth: 650 }} size="small" aria-label="a dense table">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell align="right">Grade</TableCell>
                <TableCell align="right">Essence Cost</TableCell>
                <TableCell align="right">Cost</TableCell>
                <TableCell align="right">Book.Page</TableCell>
                <TableCell align="right">Notes</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {props.Cyberware.map((cyberware, index) => (
                <TableRow key={cyberware.Name+index}>
                  <TableCell component="th" scope="row">{cyberware.Name}</TableCell>
                  <TableCell align="right">{cyberware.Grade}{cyberware.Used ? ' (used)' : ''}</TableCell>
                  <TableCell align="right">{parseFloat(cyberware.EssCost).toFixed(2)}</TableCell>
                  <TableCell align="right">{new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(cyberware.Cost)}</TableCell>
                  <TableCell align="right">{cyberware.BookPage}</TableCell>
                  <TableCell align="right">{cyberware.Notes}</TableCell>
                  <TableCell align="right">
                      <Button color="secondary" onClick={() => handleRemoveCyberware(index)}>Remove</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
    <br></br>
    <hr></hr>
    <h3>Bioware</h3>
    <Box sx={{ width: '100%' }}>Body Index / Essence Index: {BodyIndexPointsSpent}/{parseFloat(props.Essence-EssencePointsSpent+3).toFixed(2)}</Box>
    {/* Bioware stress and drawbacks follow Man & Machine (SR3). */}
    {props.Edition === 'SR3' && (
      <BiowareEffects showIndex={false} character={{ bioware: SelectedBioware, cyberware: props.Cyberware, powers: props.Powers }} />
    )}
    {!isSR3 && BiowareError && <Box sx={{ color: '#a00', fontWeight: 700 }}>{BiowareError}</Box>}
    <br></br>
    {isSR3 ? (
      <ImplantCatalog
        data={BiowareData} groups={BIO_GROUPS} columns={BIO_COLUMNS} kind="bioware"
        Edition={props.Edition} BooksFilter={props.BooksFilter} chargen={inChargen}
        selectedItem={NewBioware || null} onSelect={selectBioware} defaultCategory="STANDARD"
      >
        {NewBioware && (
          <>
        {biowareCulturedEligible && (
          <div style={{ margin: '8px 0' }}>
            <FormLabel component="legend" style={{ fontSize: '0.85em', marginBottom: 4 }}>Grade</FormLabel>
            <RadioGroup row value={NewBiowareGrade} onChange={(e) => { setNewBiowareGrade(e.target.value); if (e.target.value === 'cultured') setNewBiowareUsed(false); setBiowareError(''); }}>
              <FormControlLabel value="standard" control={<Radio />} label="Basic" />
              <FormControlLabel value="cultured" control={<Radio />} label={`Cultured (BioIndex ×0.75, Cost ×4, Availability +2/×5)`} />
            </RadioGroup>
          </div>
        )}
        {biowareUsedEligible && (
          <FormControlLabel
            control={<Checkbox checked={NewBiowareUsed} onChange={(e) => setNewBiowareUsed(e.target.checked)} />}
            label="Used (60% cost, 1 permanent Stress point)"
          />
        )}
        <TextField style={{'width':'120px', 'marginRight':'20px'}}
          id="bioware-bioindex-display"
          disabled={true}
          label="BioIndex"
          value={biowareDisplayBioIndex()}
        />
        <TextField style={{'width':'140px', 'marginRight':'20px'}}
          id="bioware-availability-display"
          disabled={true}
          label="Availability"
          value={biowareDisplayAvailability()}
        />
        <TextField style={{'width':'140px', 'marginRight':'20px'}}
        id="power-cost-input"
        disabled={true}
        label="Cost"
        type="number"
        value={biowareDisplayCost()}
        />
        <Button variant="contained" color="primary" onClick={handleAddBioware}>
        Add Bioware
        </Button>
            {BiowareError && <Box sx={{ color: '#a00', fontWeight: 700, mt: 1 }}>{BiowareError}</Box>}
          </>
        )}
      </ImplantCatalog>
    ) : (
    <>
    <FormControl style={{'width':'200px'}}>
    <InputLabel  id="skill-label" shrink>Bioware Categories</InputLabel>
    <NativeSelect
        id="skill-dropdown"
        value={BiowareSelectedCategory}
        onChange={handleBiowareCategoryChange}>
        {BiowareCategories.map(catName => (
        <option key={catName} value={catName}>{catName}</option>
        ))}
    </NativeSelect>
    </FormControl>
    <br></br>
    <br></br>
{BiowareSelectedCategory && (
    <SearchableSelect
      items={BiowareData[BiowareSelectedCategory] ?? []}
      value={NewBiowareIndex}
      onChange={handleBiowareChange}
      label={BiowareSelectedCategory}
      renderItem={(bio, i) => {
        const bookCode = bio.BookPage.split('.')[0];
        if (wrongEdition(bookCode, props.Edition)) return null;
        return (
          <FilteredMenuItem
            allowed={props.BooksFilter.includes(bookCode)}
            bookCode={bookCode}
            key={i} value={i}
          >
            {bio.Name} - BioIndex Cost: {bio.BioIndex}
          </FilteredMenuItem>
        );
      }}
      style={{ minWidth: 650 }}
    />
    )}
    {NewBioware && (
    <>
        {biowareCulturedEligible && (
          <div style={{ margin: '8px 0' }}>
            <FormLabel component="legend" style={{ fontSize: '0.85em', marginBottom: 4 }}>Grade</FormLabel>
            <RadioGroup row value={NewBiowareGrade} onChange={(e) => { setNewBiowareGrade(e.target.value); if (e.target.value === 'cultured') setNewBiowareUsed(false); setBiowareError(''); }}>
              <FormControlLabel value="standard" control={<Radio />} label="Basic" />
              <FormControlLabel value="cultured" control={<Radio />} label={`Cultured (BioIndex ×0.75, Cost ×4, Availability +2/×5)`} />
            </RadioGroup>
          </div>
        )}
        {biowareUsedEligible && (
          <FormControlLabel
            control={<Checkbox checked={NewBiowareUsed} onChange={(e) => setNewBiowareUsed(e.target.checked)} />}
            label="Used (60% cost, 1 permanent Stress point)"
          />
        )}
        <TextField style={{'width':'120px', 'marginRight':'20px'}}
          id="bioware-bioindex-display"
          disabled={true}
          label="BioIndex"
          value={biowareDisplayBioIndex()}
        />
        <TextField style={{'width':'140px', 'marginRight':'20px'}}
          id="bioware-availability-display"
          disabled={true}
          label="Availability"
          value={biowareDisplayAvailability()}
        />
        <TextField style={{'width':'140px', 'marginRight':'20px'}}
        id="power-cost-input"
        disabled={true}
        label="Cost"
        type="number"
        value={biowareDisplayCost()}
        />
        <Button variant="contained" color="primary" onClick={handleAddBioware}>
        Add Bioware
        </Button>
        <div>Notes:{NewBiowareDesc}</div>
    </>
    )}
    </>
    )}
    <br></br><br></br>
    <h4>Bioware</h4>
    <TableContainer component={Paper}>
        <Table sx={{ minWidth: 650 }} size="small" aria-label="a dense table">
            <TableHead>
            <TableRow>
                <TableCell>Name</TableCell>
                <TableCell align="right">Grade</TableCell>
                <TableCell align="right">BioIndex Cost</TableCell>
                <TableCell align="right">Cost</TableCell>
                <TableCell align="right">Book.Page</TableCell>
                <TableCell align="right">Notes</TableCell>
                <TableCell align="right">Actions</TableCell>
            </TableRow>
            </TableHead>
            <TableBody>
            {props.Bioware.map((bioware, index) => (
                <TableRow key={bioware.Name+index}>
                    <TableCell component="th" scope="row">{bioware.Name}</TableCell>
                    <TableCell align="right">{bioware.Grade === 'cultured' ? 'Cultured' : bioware.Used ? 'Used' : '—'}</TableCell>
                    <TableCell align="right">{bioware.BioIndex}</TableCell>
                    <TableCell align="right">{new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(bioware.Cost)}</TableCell>
                    <TableCell align="right">{bioware.BookPage}</TableCell>
                    <TableCell align="right">{bioware.Notes}</TableCell>
                    <TableCell align="right">
                        <Button color="secondary" onClick={() => handleRemoveBioware(index)}>Remove</Button>
                    </TableCell>
                </TableRow>
            ))}
            </TableBody>
        </Table>
    </TableContainer>



    </>)
    


}