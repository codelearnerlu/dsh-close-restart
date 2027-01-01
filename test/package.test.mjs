import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const packageJson = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));
const patch = await readFile(new URL('cordis.patch.yml', root), 'utf8');

test('package is a self-contained DSH bundle with public metadata', () => {
  assert.equal(packageJson.name, 'dsh-close-restart');
  assert.notEqual(packageJson.private, true);
  assert.equal(packageJson.license, 'MIT');
  assert.equal(packageJson.type, 'module');
  assert.equal(packageJson.dsh.bundle.patch, './cordis.patch.yml');
  assert.ok(packageJson.files.includes('index.js'));
  assert.ok(packageJson.files.includes('client.js'));
  assert.ok(packageJson.files.includes('locale/*.json'));
  assert.equal(packageJson.engines.dsh, '>=0.3.0-rc.5 <0.5.0-0');
});

test('bundle patch inserts the package host entry', () => {
  assert.match(patch, /^- insert:/m);
  assert.match(patch, /id: close-restart/);
  assert.match(patch, /name: dsh-close-restart/);
});

test('runtime exports and localized display metadata exist', async () => {
  assert.equal(packageJson.exports['.'], './index.js');
  assert.equal(packageJson.exports['./client'], './client.js');
  assert.equal(packageJson.exports['./icon'], './icon.svg');
  for (const relative of ['index.js', 'client.js', 'icon.svg', 'locale/en.json', 'locale/zh.json']) {
    const content = await readFile(new URL(relative, root), 'utf8');
    assert.ok(content.length > 0, `${relative} is empty`);
  }
  for (const locale of ['en', 'zh']) {
    const value = JSON.parse(await readFile(new URL(`locale/${locale}.json`, root), 'utf8'));
    assert.equal(typeof value.meta.title, 'string');
    assert.ok(value.meta.title.length > 0);
    assert.ok(value.meta.description.length > 20);
  }
});

test('icon uses two separate, readable glyphs and README references the rendered raster', async () => {
  const svg = await readFile(new URL('icon.svg', root), 'utf8');
  assert.match(svg, /viewBox="0 0 64 64"/);
  assert.equal((svg.match(/<g /g) ?? []).length, 2, 'restart arrow and power symbol are separate groups');
  assert.match(svg, /stroke="#e9eef8"/, 'restart arrow is off-white');
  assert.match(svg, /stroke="#f4d58a"/, 'power symbol is warm gold');
  const readme = await readFile(new URL('README.md', root), 'utf8');
  assert.match(readme, /dsh-close-restart\/main\/assets\/market-icon\.png/);
});
