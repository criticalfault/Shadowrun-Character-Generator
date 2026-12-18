import { parseDamageCode, ammoDamage, canSwapAmmo, ownedAmmoTypes } from './ammo';

const predator = { Name: 'Ares Predator (HPist)', Damage: '9M', Ammunition: '15(c)' };

test('parses codes, including shotgun slug/shot and existing flechette', () => {
  expect(parseDamageCode('9M')).toMatchObject({ power: 9, level: 'M', flechette: false, stun: false });
  expect(parseDamageCode('9S(f)')).toMatchObject({ power: 9, level: 'S', flechette: true });
  expect(parseDamageCode('8S/10D(f)')).toMatchObject({ power: 8, level: 'S', hasShot: true });
  expect(parseDamageCode('(STR+2)M')).toBeNull();
});

test('SR3 p. 116: explosive +1, EX +2, flechette +1 level with (f), gel −2 Stun', () => {
  expect(ammoDamage(predator, 'Regular').damage).toBe('9M');
  expect(ammoDamage(predator, 'Explosive').damage).toBe('10M');
  expect(ammoDamage(predator, 'EX Explosive').damage).toBe('11M');
  expect(ammoDamage(predator, 'Flechette').damage).toBe('9S(f)');
  expect(ammoDamage(predator, 'Gel').damage).toBe('7M Stun');
  expect(ammoDamage(predator, 'APDS').damage).toBe('9M');
  expect(ammoDamage(predator, 'APDS').note).toMatch(/Halves/);
});

test('CC pp. 38-39: glazer +2 and +1 level, mercury +1 level, hollow point +1', () => {
  expect(ammoDamage(predator, 'Glazer').damage).toBe('11S');
  expect(ammoDamage(predator, 'Mercury').damage).toBe('9S');
  expect(ammoDamage(predator, 'Hollow Point').damage).toBe('10M');
  expect(ammoDamage(predator, 'Capsule').damage).toBe('7M Stun');
});

test('flechette never goes past Deadly, and an (f) gun is unchanged', () => {
  expect(ammoDamage({ ...predator, Damage: '12D' }, 'Flechette').damage).toBe('12D(f)');
  const viper = { Name: 'Ares Viper Slivergun (HPist)', Damage: '9S(f)', Ammunition: '30(c)' };
  expect(ammoDamage(viper, 'Flechette').damage).toBe('9S(f)');
  expect(ammoDamage(viper, 'Flechette').note).toMatch(/Already a flechette/);
});

test('shotguns load special ammo as slugs', () => {
  const r = ammoDamage({ Name: 'Remington 990 (ShtG)', Damage: '8S/10D(f)', Ammunition: '8(m)' }, 'Explosive');
  expect(r.damage).toBe('9S');
  expect(r.note).toMatch(/Slug rounds/);
});

test('weapon modifications are applied first', () => {
  expect(ammoDamage(predator, 'Explosive', '10M').damage).toBe('11M');
});

test('tasers, launchers, stun weapons and melee keep their own ammo', () => {
  expect(canSwapAmmo(predator)).toBe(true);
  expect(canSwapAmmo({ Name: 'Defiance Super Shock (Tasr)', Damage: '10S Stun', Ammunition: '4(m)' })).toBe(false);
  expect(canSwapAmmo({ Name: 'Ares Antioch(GrLn)', Damage: '(Grenade)', Ammunition: '8(m)' })).toBe(false);
  expect(canSwapAmmo({ Name: 'Panther Assault Cannon (ACan)', Damage: '18D', Ammunition: '15(c)' })).toBe(false);
  expect(canSwapAmmo({ Name: 'Katana(EDG)', Damage: '(STR+3)M' })).toBe(false);
});

test('owned ammo types come from Ammunition items', () => {
  const owned = ownedAmmoTypes([{ Type: 'Ammunition', Name: '15-Rnd Clip (APDS)' }, { Type: 'Firearms', Name: 'X (Gel)' }]);
  expect([...owned]).toEqual(['APDS']);
});
