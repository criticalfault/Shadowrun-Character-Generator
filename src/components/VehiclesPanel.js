import React, { useMemo, useState } from 'react';
import FilteredMenuItem from './FilteredMenuItem';

import { isWrongEdition as wrongEdition } from '../utils/editions';
import SearchableSelect from './SearchableSelect';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Paper from '@mui/material/Paper';

//New Vehicle Display
import { styled } from '@mui/material/styles';
import Card from '@mui/material/Card';
import CardActions from '@mui/material/CardActions';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Grid from '@mui/material/Grid';

// Pre-import all edition data so Vite can bundle them (no runtime require)
const allVehicles = import.meta.glob('../data/*/Vehicles.json', { eager: true });
const allDrones = import.meta.glob('../data/*/Drones.json', { eager: true });
import VehicleModsModal, { applyVehicleMods, parseSplit, StatDelta } from './VehicleModsModal';
import VehicleWeaponMounts from './VehicleWeaponMounts';
import { useGearData } from '../utils/gearData';
import { vehicleAddProblems } from '../utils/vehicles';
import Alert from '@mui/material/Alert';

// Vehicle weapon names → their Type (MMG, Autocannon…), used to size them for mounts.
// Only these gear categories are loaded for the Vehicles tab.
const VEHICLE_WEAPON_CATEGORIES = ['Vehicle Weapons', 'VehicleFire'];
function vehicleWeaponTypeMap(gearData) {
  const map = {};
  for (const cat of VEHICLE_WEAPON_CATEGORIES) {
    for (const w of gearData?.[cat]?.entries ?? []) if (w.Name && w.Type) map[w.Name] = w.Type;
  }
  return map;
}

const VEHICLE_CATEGORY_ORDER = [
  'Motorcycles', 'Subcompacts & Economy Cars', 'Cars & Sedans', 'Sports Cars', 'Limousines',
  'Off-Road & Utility', 'Vans & Pickups', 'Trucks & Buses', 'Military Ground Vehicles',
  'Hovercraft', 'Boats', 'Ships', 'Submarines',
  'Rotorcraft & VTOL', 'Fixed-Wing Aircraft', 'Military Aircraft & LAVs', 'Airships',
  'Semiballistic & Suborbital', 'Other',
];
const vehicleCategory = (v) => v.Category || 'Other';
const categoryRank = (v) => {
  const i = VEHICLE_CATEGORY_ORDER.indexOf(vehicleCategory(v));
  return i === -1 ? VEHICLE_CATEGORY_ORDER.length : i;
};
const sortedCache = new WeakMap();
function sortVehiclesByCategory(list) {
  if (!list) return list;
  if (!sortedCache.has(list)) {
    sortedCache.set(list, list
      .map((v, i) => ({ v, i }))
      .sort((a, b) => categoryRank(a.v) - categoryRank(b.v) || a.i - b.i)
      .map(({ v }) => v));
  }
  return sortedCache.get(list);
}

export default function VehiclesPanel(props) {
  const { data: vehicleWeaponGear } = useGearData(props.Edition, VEHICLE_WEAPON_CATEGORIES);
  const vehicleWeaponTypes = useMemo(() => vehicleWeaponTypeMap(vehicleWeaponGear), [vehicleWeaponGear]);
  // Sort vehicles into catalog groups (motorcycles, vans, boats...) keeping book order within each group.
  const VehicleData = sortVehiclesByCategory(allVehicles[`../data/${props.Edition}/Vehicles.json`]?.default);
  const DronesData = allDrones[`../data/${props.Edition}/Drones.json`]?.default;

  const CalcTotalNuyenSpent = () => {
    let TotalNuyen = 0;
    props.Vehicles.forEach(function(vehicle) {
      TotalNuyen += parseInt(vehicle['$Cost']) || 0;
      (vehicle.vehicleMods || []).forEach(function(mod) {
        TotalNuyen += parseInt(mod.cost) || 0;
      });
    });
    props.Drones.forEach(function(drone) {
      TotalNuyen += parseInt(drone['$Cost']) || 0;
      (drone.vehicleMods || []).forEach(function(mod) {
        TotalNuyen += parseInt(mod.cost) || 0;
      });
    });
    return TotalNuyen;
  }

  const [NewVehicle, setNewVehicle]           = useState();
  const [NewVehicleCost, setNewVehicleCost]   = useState();
  const [NewVehicleIndex, setNewVehicleIndex] = useState(-1);
  const [NewVehicleDesc, setNewVehicleDesc]   = useState('');
  const [SelectedVehicle, setSelectedVehicle] = useState(props.Vehicles);
  const [NewDrone, setNewDrone]           = useState();
  const [NewDroneCost, setNewDroneCost]   = useState();
  const [NewDroneIndex, setNewDroneIndex] = useState(-1);
  const [NewDroneDesc, setNewDroneDesc]   = useState('');
  const [SelectedDrone, setSelectedDrone] = useState(props.Drones);

  const handleDroneChange = (event) => { 
    if(event.target.value === -1){
      return;
    }
    const TempDrone = DronesData[event.target.value];
    setNewDrone(TempDrone);
    setNewDroneIndex(event.target.value)
    setNewDroneCost(TempDrone['$Cost']);
    if(TempDrone.hasOwnProperty('Notes')){
      setNewDroneDesc(TempDrone.Notes)
    }
  }

  const chargen = props.Edition === 'SR3' && props.step !== 'finalized';
  const addOpts = { edition: props.Edition, chargen, enforceAvailability: props.EnforceAvailability !== false };
  const [AddError, setAddError] = useState('');

  const handleAddDrone = () => {
    if (NewDrone) {
      const problems = vehicleAddProblems(NewDrone, addOpts);
      if (problems.length) { setAddError(`${NewDrone.name}: ${problems.join(' ')}`); return; }
      setAddError('');
      const DroneToAdd = {...NewDrone};
      DroneToAdd.vehicleMods = [];
      setSelectedDrone(prevDrone => [...prevDrone, DroneToAdd]);
      setNewDrone('');
      setNewDroneIndex('');
      props.onChangeDrones([...SelectedDrone, DroneToAdd]);
    }
  }

  const handleRemoveDrone = (index) => {
    const editedDrone = [...SelectedDrone];
    editedDrone.splice(index, 1);
    setSelectedDrone(editedDrone);
    props.onChangeDrones([...editedDrone]);
  };

  const handleVehicleChange = (event) => {
    if(event.target.value === -1){
      return;
    }
    const TempVehicle = VehicleData[event.target.value];
    setNewVehicle(TempVehicle);
    setNewVehicleIndex(event.target.value)
    setNewVehicleCost(TempVehicle['$Cost']);
    if(TempVehicle.hasOwnProperty('Notes')){
      setNewVehicleDesc(TempVehicle.Notes)
    }
  }

  const handleAddVehicle = () => {
    if (NewVehicle) {
      const problems = vehicleAddProblems(NewVehicle, addOpts);
      if (problems.length) { setAddError(`${NewVehicle.name}: ${problems.join(' ')}`); return; }
      setAddError('');
      const VehicleToAdd = {...NewVehicle};
      VehicleToAdd.vehicleMods = [];
      setSelectedVehicle(prevVehicle => [...prevVehicle, VehicleToAdd]);
      setNewVehicle('');
      setNewVehicleIndex(-1);
      props.onChangeVehicle([...SelectedVehicle, VehicleToAdd]);
    }
  }

  const handleRemoveVehicle = (index) => {
    const editedVehicle = [...SelectedVehicle];
    editedVehicle.splice(index, 1);
    setSelectedVehicle(editedVehicle);
    props.onChangeVehicle([...editedVehicle]);
  };

  const Item = styled(Paper)(({ theme }) => ({
    backgroundColor: theme.palette.mode === 'dark' ? '#1A2027' : '#fff',
    ...theme.typography.body2,
    padding: theme.spacing(1),
    textAlign: 'center',
    color: theme.palette.text.secondary,
  }));

  // Vehicle mods modal state
  const [vehicleModsOpen, setVehicleModsOpen] = useState(false);
  const [vehicleModsTarget, setVehicleModsTarget] = useState(null);
  const [vehicleModsIndex, setVehicleModsIndex] = useState(-1);

  const handleOpenVehicleMods = (index) => {
    setVehicleModsTarget(props.Vehicles[index]);
    setVehicleModsIndex(index);
    setVehicleModsOpen(true);
  };

  const handleSaveVehicleMods = (index, mods) => {
    const edited = [...props.Vehicles];
    edited[index] = { ...edited[index], vehicleMods: mods };
    setSelectedVehicle(edited);
    props.onChangeVehicle(edited);
    setVehicleModsOpen(false);
  };

  // Drone mods modal state
  const [droneModsOpen, setDroneModsOpen] = useState(false);
  const [droneModsTarget, setDroneModsTarget] = useState(null);
  const [droneModsIndex, setDroneModsIndex] = useState(-1);

  const handleOpenDroneMods = (index) => {
    setDroneModsTarget(props.Drones[index]);
    setDroneModsIndex(index);
    setDroneModsOpen(true);
  };

  const handleSaveDroneMods = (index, mods) => {
    const edited = [...props.Drones];
    edited[index] = { ...edited[index], vehicleMods: mods };
    setSelectedDrone(edited);
    props.onChangeDrones(edited);
    setDroneModsOpen(false);
  };

  const renderVehicleStats = (v, edition) => {
    const mods = v.vehicleMods || [];
    const stats = mods.length > 0 ? applyVehicleMods(v, mods, edition) : null;

    const baseHandling = parseFloat(v.Handling) || 0;
    const ba = parseSplit(v['Body/Armor']);
    const sa = parseSplit(v['Sig/Autonav']);
    const ps = parseSplit(v['Pilot/Sensor']);

    const modHandling = stats ? baseHandling + stats.handlingDelta : baseHandling;
    const modArmor    = stats ? ba.b + stats.armorDelta : ba.b;
    const modSig      = stats ? sa.a + stats.sigDelta : sa.a;
    const modAutonav  = stats ? stats.autonavRating : sa.b;
    const modPilot    = stats ? stats.pilotRating : ps.a;
    const modSensor   = stats ? stats.sensorRating : ps.b;

    return (
      <>
        <Grid size={{ xs: 12, md:2 }}>
          <Item><strong>Handling</strong><br />
            <StatDelta base={baseHandling} modified={modHandling} lowerIsBetter={true} />
          </Item>
        </Grid>
        <Grid size={{ xs: 12, md:2 }}>
          <Item><strong>Speed/Accel</strong><br />{v['Speed/Accel']}</Item>
        </Grid>
        <Grid size={{ xs: 12, md:2 }}>
          <Item><strong>Body/Armor</strong><br />
            {ba.a}/<StatDelta base={ba.b} modified={modArmor} />
          </Item>
        </Grid>
        <Grid size={{ xs: 12, md:2 }}>
          <Item><strong>Sig/Autonav</strong><br />
            <StatDelta base={sa.a} modified={modSig} lowerIsBetter={true} />/
            <StatDelta base={sa.b} modified={modAutonav} />
          </Item>
        </Grid>
        <Grid size={{ xs: 12, md:2 }}>
          <Item><strong>Pilot/Sensor</strong><br />
            <StatDelta base={ps.a} modified={modPilot} />{ps.b !== null ? <>/<StatDelta base={ps.b} modified={modSensor} /></> : ''}
          </Item>
        </Grid>
        <Grid size={{ xs: 12, md:2 }}>
          <Item><strong>Cargo/Load</strong><br />{v['Cargo/Load']}</Item>
        </Grid>
        {stats && stats.ecmRating != null && (
          <Grid size={{ xs: 12, md:2 }}>
            <Item><strong>ECM</strong><br /><span style={{ color: '#4caf50', fontWeight: 'bold' }}>{stats.ecmRating}</span></Item>
          </Grid>
        )}
        {stats && stats.eccmRating != null && (
          <Grid size={{ xs: 12, md:2 }}>
            <Item><strong>ECCM</strong><br /><span style={{ color: '#4caf50', fontWeight: 'bold' }}>{stats.eccmRating}</span></Item>
          </Grid>
        )}
        {stats && stats.edRating != null && (
          <Grid size={{ xs: 12, md:2 }}>
            <Item><strong>ED</strong><br /><span style={{ color: '#4caf50', fontWeight: 'bold' }}>{stats.edRating}</span></Item>
          </Grid>
        )}
        {stats && stats.ecdRating != null && (
          <Grid size={{ xs: 12, md:2 }}>
            <Item><strong>ECD</strong><br /><span style={{ color: '#4caf50', fontWeight: 'bold' }}>{stats.ecdRating}</span></Item>
          </Grid>
        )}
      </>
    );
  };

  const handleUpdateVehicle = (index, updated) => {
    const edited = [...props.Vehicles];
    edited[index] = updated;
    setSelectedVehicle(edited);
    props.onChangeVehicle(edited);
  };

  const handleUpdateDrone = (index, updated) => {
    const edited = [...props.Drones];
    edited[index] = updated;
    setSelectedDrone(edited);
    props.onChangeDrones(edited);
  };

  const renderMounts = (v, onChange) => (
    <Grid size={{ xs: 12, md: 12 }}>
      <VehicleWeaponMounts
        vehicle={v}
        onChange={onChange}
        gear={props.Gear ?? []}
        allVehicles={props.Vehicles}
        allDrones={props.Drones}
        vehicleWeaponTypes={vehicleWeaponTypes}
      />
    </Grid>
  );

  const renderDronesNew = () => {
    return props.Drones.map((drone, index) => (
      <Card sx={{ minWidth: 275, marginTop: 2 }} key={index}>
      <CardContent>
        <Typography variant="h5" component="div">
          {drone.name}
        </Typography>
        <Typography variant="h5" component="div">
        {new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(drone['$Cost'])}
        </Typography>
        <Grid container spacing={2}>
          {renderVehicleStats(drone, props.Edition)}
          <Grid size={{ xs: 12, md:2 }}>
            <Item><strong>Notes</strong><br></br> {drone.Notes}</Item>
          </Grid>
          <Grid size={{ xs: 12, md:12 }}>
            <Item><strong>Mods</strong>
            <ul>
              {(drone.vehicleMods || []).map((mod, index2) => (
                <li key={index2}>{mod.label} — {new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(mod.cost)}</li>
              ))}
             </ul>
            </Item>
          </Grid>
          {renderMounts(drone, (updated) => handleUpdateDrone(index, updated))}
        </Grid>
      </CardContent>
      <CardActions>
        <Button size="small" onClick={() => handleOpenDroneMods(index)}>Modify</Button>
        <Button size="small" onClick={() => handleRemoveDrone(index)}>Remove</Button>
      </CardActions>
    </Card>))
  }

  const renderVehiclesNew = () => {
    return props.Vehicles.map((vehicle, index) => (
      <Card sx={{ minWidth: 275, marginTop: 2 }} key={index}>
      <CardContent>
        <Typography variant="h5" component="div">
          {vehicle.name}
        </Typography>
        <Typography variant="h5" component="div">
        {new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(vehicle['$Cost'])}
        </Typography>
        <Grid container spacing={2}>
          {renderVehicleStats(vehicle, props.Edition)}
          <Grid size={{ xs: 12, md:2 }}>
            <Item><strong>Seating</strong><br></br> {vehicle['Seating']}</Item>
          </Grid>
          <Grid size={{ xs: 12, md:12 }}>
            <Item><strong>Notes</strong><br></br> {vehicle.Notes}</Item>
          </Grid>
          <Grid size={{ xs: 12, md:12 }}>
            <Item><strong>Mods</strong>
            <ul>
              {(vehicle.vehicleMods || []).map((mod, index2) => (
                <li key={index2}>{mod.label} — {new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(mod.cost)}</li>
              ))}
            </ul>
            </Item>
          </Grid>
          {renderMounts(vehicle, (updated) => handleUpdateVehicle(index, updated))}
        </Grid>
      </CardContent>
      <CardActions>
        <Button size="small" onClick={() => handleOpenVehicleMods(index)}>Modify</Button>
        <Button size="small" onClick={() => handleRemoveVehicle(index)}>Remove</Button>
      </CardActions>
    </Card>)
    )
  }




    return ( <>
    <div style={{ width: '250px' }}>
        Nuyen Spent: {new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(CalcTotalNuyenSpent())}
    </div>
    {AddError && <Alert severity="error" onClose={() => setAddError('')} sx={{ my: 1 }}>{AddError}</Alert>}
    <h3>Vehicles</h3>
    <SearchableSelect
      items={VehicleData}
      value={NewVehicleIndex}
      onChange={handleVehicleChange}
      label="Vehicles"
      getLabel={(v) => v.name}
      getGroup={vehicleCategory}
      renderItem={(vehicle, i, filteredIdx) => {
        const bookCode = vehicle['Book.Page'].split('.')[0];
        if (wrongEdition(bookCode, props.Edition)) return null;
        return (
          <FilteredMenuItem
            allowed={props.BooksFilter.includes(bookCode)}
            bookCode={bookCode}
            key={i} value={filteredIdx}
          >
            {vehicle.name}
          </FilteredMenuItem>
        );
      }}
      style={{ minWidth: 650, marginTop: 20 }}
    />

    {NewVehicle && (
        <div style={{marginTop:20 }}>
          <TextField style={{'width':'100px', 'marginRight':'20px'}} id="power-cost-input" disabled={true}  label="Cost" type="number" value={NewVehicleCost} />
          <Button variant="contained" color="primary" onClick={handleAddVehicle}>
            Add Vehicle
          </Button>
          <div>Notes:{NewVehicleDesc}</div>
        </div>
    )}
    <br></br><br></br>
    <VehicleModsModal
      open={vehicleModsOpen}
      vehicle={vehicleModsTarget}
      vehicleIndex={vehicleModsIndex}
      onClose={() => setVehicleModsOpen(false)}
      onSave={handleSaveVehicleMods}
      Edition={props.Edition}
    />
    {renderVehiclesNew()}
    <hr style={{marginTop:30, marginBottom:30}}></hr>
      <h3>Drones</h3>
      <SearchableSelect
        items={DronesData}
        value={NewDroneIndex}
        onChange={handleDroneChange}
        label="Drones"
        getLabel={(d) => d.name}
        renderItem={(drone, i) => {
          const bookCode = drone['Book.Page'].split('.')[0];
          if (wrongEdition(bookCode, props.Edition)) return null;
          return (
            <FilteredMenuItem
              allowed={props.BooksFilter.includes(bookCode)}
              bookCode={bookCode}
              key={i} value={i}
            >
              {drone.name}
            </FilteredMenuItem>
          );
        }}
        style={{ minWidth: 650 }}
      />

    {NewDrone && (
        <div style={{marginTop:20 }}>
            <TextField style={{'width':'100px', 'marginRight':'20px'}}
            id="power-cost-input"
            disabled={true}
            label="Cost"
            type="number"
            value={NewDroneCost}
            />
            <Button variant="contained" color="primary" onClick={handleAddDrone}>
            Add Drone
            </Button>
            <div>Notes:{NewDroneDesc}</div>
        </div>
    )}
    <br></br><br></br>
      {renderDronesNew()}
    <VehicleModsModal
      open={droneModsOpen}
      vehicle={droneModsTarget}
      vehicleIndex={droneModsIndex}
      onClose={() => setDroneModsOpen(false)}
      onSave={handleSaveDroneMods}
      Edition={props.Edition}
    />
    </>)

}