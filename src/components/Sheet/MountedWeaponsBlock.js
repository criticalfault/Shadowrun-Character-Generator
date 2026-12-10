import React from 'react';
import { getVehicleMounts, mountLabel, ammoCapacity } from '../../utils/vehicleWeaponMounts';

// Printable list of weapons in a vehicle's hardpoints/firmpoints, with ammo boxes to track.
const MountedWeaponsBlock = ({ vehicle }) => {
  const mounts = getVehicleMounts(vehicle);
  const rows = mounts
    .map((m) => ({ mount: m, weapon: vehicle.mountedWeapons?.[m.key] }))
    .filter((r) => r.weapon);
  if (rows.length === 0) return null;

  return (
    <div style={{ padding: '4px 8px', borderTop: '1px solid #ddd', fontSize: '0.78rem', color: '#222' }}>
      <div style={{ fontWeight: 700, textTransform: 'uppercase', fontSize: '0.65rem', color: '#555', letterSpacing: '0.04em', marginBottom: 2 }}>
        Mounted Weapons
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <tbody>
          {rows.map(({ mount, weapon }) => {
            const cap = ammoCapacity(weapon, weapon.weaponClass, weapon.binCF).total;
            return (
              <tr key={mount.key}>
                <td style={{ padding: '1px 4px 1px 0', color: '#555', whiteSpace: 'nowrap' }}>{mountLabel(mount).replace(' (stock)', '')}</td>
                <td style={{ padding: '1px 4px' }}><strong>{weapon.name}</strong></td>
                <td style={{ padding: '1px 4px', whiteSpace: 'nowrap' }}>{weapon.damage}</td>
                <td style={{ padding: '1px 4px', whiteSpace: 'nowrap' }}>{weapon.mode}</td>
                <td style={{ padding: '1px 0 1px 4px', whiteSpace: 'nowrap', textAlign: 'right' }}>
                  Ammo {weapon.ammoLoaded}/{cap} {weapon.ammoType !== 'Standard' ? `(${weapon.ammoType})` : ''}
                  <span style={{ display: 'inline-block', width: 40, borderBottom: '1px solid #999', marginLeft: 6 }} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default MountedWeaponsBlock;
