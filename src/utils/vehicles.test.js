import { vehicleAddProblems } from './vehicles';

describe('vehicleAddProblems', () => {
  const opts = { edition: 'SR3', chargen: true, enforceAvailability: true };
  it('allows Availability 8 or lower at chargen', () => {
    expect(vehicleAddProblems({ Availability: '8/8 days' }, opts)).toEqual([]);
    expect(vehicleAddProblems({ Availability: '3/72hrs' }, opts)).toEqual([]);
  });
  it('blocks Availability above 8 at chargen', () => {
    expect(vehicleAddProblems({ Availability: '10/10 days' }, opts)).toHaveLength(1);
  });
  it('blocks Not Available (NA, n/a) at chargen', () => {
    expect(vehicleAddProblems({ Availability: 'NA' }, opts)).toHaveLength(1);
    expect(vehicleAddProblems({ Availability: 'n/a' }, opts)).toHaveLength(1);
    expect(vehicleAddProblems({ Availability: 'NA' }, { ...opts, chargen: false })).toEqual([]);
  });
  it('blocks "-" only when the vehicle costs over 1,000,000', () => {
    expect(vehicleAddProblems({ Availability: '-', $Cost: '1262000' }, opts)).toHaveLength(1);
    expect(vehicleAddProblems({ Availability: '-', $Cost: '1000000' }, opts)).toEqual([]);
    expect(vehicleAddProblems({ Availability: '-', $Cost: '650000' }, opts)).toEqual([]);
    expect(vehicleAddProblems({ Availability: '-', $Cost: '9000000000' }, { ...opts, chargen: false })).toEqual([]);
  });
  it('is off after chargen, with the toggle off, and for SR2', () => {
    const v = { Availability: '15/15 days' };
    expect(vehicleAddProblems(v, { ...opts, chargen: false })).toEqual([]);
    expect(vehicleAddProblems(v, { ...opts, enforceAvailability: false })).toEqual([]);
    expect(vehicleAddProblems(v, { ...opts, edition: 'SR2' })).toEqual([]);
  });
});
