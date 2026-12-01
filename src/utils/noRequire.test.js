// The browser (Vite) build has no CommonJS loader, so app code must use import.
// Jest does support require(), so without this check the tests can pass while the app crashes.
const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, '..');
const appFiles = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const full = path.join(dir, entry.name);
  if (entry.isDirectory()) return entry.name === '__mocks__' ? [] : appFiles(full);
  return /\.(js|jsx)$/.test(entry.name) && !/\.test\.(js|jsx)$/.test(entry.name) && entry.name !== 'setupTests.js' ? [full] : [];
});

test('app code does not call require()', () => {
  const offenders = appFiles(srcDir).filter((file) =>
    fs.readFileSync(file, 'utf8')
      .split('\n')
      .some((line) => /(^|[^.\w])require\(/.test(line) && !/^\s*\/\//.test(line)));
  expect(offenders.map((f) => path.relative(srcDir, f))).toEqual([]);
});
