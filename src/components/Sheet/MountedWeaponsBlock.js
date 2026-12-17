import React from 'react';
import {
  getVehicleMounts, mountLabel, mountPointUsage, ammoCapacity, MOUNT_TYPES, ROUNDS_PER_SHOT,
  updateMountedWeapon, fireMountedWeapon, reloadMountedWeapon,
} from '../../utils/vehicleWeaponMounts';

const labelStyle = { fontWeight: 700, textTransform: 'uppercase', fontSize: '0.65rem', color: '#555', letterSpacing: '0.04em' };
const row = { padding: '3px 0', borderBottom: '1px solid #eee' };
const btn = {
  font: 'inherit', fontSize: '0.7rem', fontWeight: 700, padding: '1px 6px', marginLeft: 3,
  border: '1px solid #888', borderRadius: 3, background: '#f5f5f5', color: '#222', cursor: 'pointer',
};

// Modes the weapon can fire, in book order (SS, SA, BF, FA).
function weaponModes(mode) {
  const modes = String(mode || '').toUpperCase().split('/').map((m) => m.trim());
  return Object.keys(ROUNDS_PER_SHOT).filter((m) => modes.includes(m));
}

// Weapon mounts on a vehicle/drone sheet card. With onChange (the editable sheet)
// players can fire, reload and set rounds; without it (shared/read-only sheet) it is display only.
// Buttons are hidden when printing; the printout keeps a blank line to tally rounds by hand.
const MountedWeaponsBlock = ({ vehicle, onChange }) => {
  const mounts = getVehicleMounts(vehicle);
  if (mounts.length === 0) return null;
  const usage = mountPointUsage(vehicle);
  const editable = typeof onChange === 'function';

  return (
    <div style={{ padding: '4px 8px', borderTop: '1px solid #ddd', fontSize: '0.78rem', color: '#222' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
        <span style={labelStyle}>Weapon Mounts</span>
        <span style={{ fontSize: '0.65rem', color: usage.over ? '#c62828' : '#777' }}>
          Mount points {usage.used} / Body {usage.body}
        </span>
      </div>
      {mounts.map((mount) => {
        const weapon = vehicle.mountedWeapons?.[mount.key];
        const label = mountLabel(mount).replace(' (stock)', '');
        const manual = !MOUNT_TYPES[mount.type].remote;
        const head = (
          <span style={{ color: '#555', whiteSpace: 'nowrap', marginRight: 6 }}>
            {label}{manual && <span style={{ fontSize: '0.6rem', color: '#888' }}> (manual only)</span>}:
          </span>
        );
        if (!weapon) {
          return (
            <div key={mount.key} style={row}>
              {head}
              <span style={{ color: '#999' }}>
                Empty{editable && <span className="no-print"> — mount a weapon on the Vehicles tab</span>}
              </span>
            </div>
          );
        }
        const cap = ammoCapacity(weapon, weapon.weaponClass, weapon.binCF).total;
        const low = cap > 0 && weapon.ammoLoaded <= cap * 0.1;
        const set = (changes) => onChange(updateMountedWeapon(vehicle, mount.key, changes));
        return (
          <div key={mount.key} style={row}>
            <div>
              {head}
              <strong>{weapon.name}</strong>
              <span style={{ marginLeft: 6 }}>{weapon.damage} · {weapon.mode}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 2, marginTop: 2 }}>
              <span style={{ color: '#555', marginRight: 4 }}>
                Ammo{weapon.ammoType && weapon.ammoType !== 'Standard' ? ` (${weapon.ammoType})` : ''}:
              </span>
              <span style={{ color: low ? '#c62828' : undefined, fontWeight: low ? 700 : undefined }}>
                {editable ? (
                  <input
                    type="number" min={0} max={cap} value={weapon.ammoLoaded}
                    aria-label={`${weapon.name} rounds loaded`}
                    onChange={(e) => set({ ammoLoaded: e.target.value })}
                    style={{ width: 60, font: 'inherit', textAlign: 'right', border: '1px solid #ccc', padding: '0 2px' }}
                  />
                ) : weapon.ammoLoaded}
                {' '}/ {cap}
              </span>
              {editable && (
                <span className="no-print" style={{ marginLeft: 4 }}>
                  {weaponModes(weapon.mode).map((m) => (
                    <button
                      key={m} type="button" style={btn} disabled={weapon.ammoLoaded <= 0}
                      title={`Fire ${m} (${ROUNDS_PER_SHOT[m]} round${ROUNDS_PER_SHOT[m] > 1 ? 's' : ''})`}
                      onClick={() => onChange(fireMountedWeapon(vehicle, mount.key, m))}
                    >
                      {m}
                    </button>
                  ))}
                  <button
                    type="button" style={btn} title="Reload to full"
                    onClick={() => onChange(reloadMountedWeapon(vehicle, mount.key))}
                  >
                    Reload
                  </button>
                </span>
              )}
              <span style={{ display: 'inline-block', flex: '1 1 30px', maxWidth: 80, borderBottom: '1px solid #999', marginLeft: 8, height: 12 }} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default MountedWeaponsBlock;
