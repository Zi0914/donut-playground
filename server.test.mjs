import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';

test('the standalone page contains its bundle payload', async () => {
  const html = await readFile(new URL('./donut-shop-standalone.html', import.meta.url), 'utf8');

  assert.match(html, /<script type="__bundler\/manifest">/);
  assert.match(html, /<script type="__bundler\/template">/);
  assert.match(html, /<three-d-stage/);
});

test('Vercel routes the site root to the standalone page', async () => {
  const config = JSON.parse(
    await readFile(new URL('./vercel.json', import.meta.url), 'utf8'),
  );

  assert.deepEqual(config.rewrites, [
    {
      source: '/',
      destination: '/donut-shop-standalone.html',
    },
  ]);
});

test('the 3D stage exports JPEG instead of 3D model files', async () => {
  const html = await readFile(new URL('./donut-shop-standalone.html', import.meta.url), 'utf8');
  const manifestText = html.match(
    /<script type="__bundler\/manifest">\s*([\s\S]*?)\s*<\/script>/,
  )?.[1];
  assert.ok(manifestText, 'bundle manifest is present');

  const manifest = JSON.parse(manifestText);
  const stageAsset = manifest['7827bc98-9331-4194-9f5d-9accd4d164ed'];
  assert.ok(stageAsset, '3D stage asset is present');
  const source = gunzipSync(Buffer.from(stageAsset.data, 'base64')).toString('utf8');

  assert.match(source, /textContent = 'Save as JPEG'/);
  assert.match(source, /'image\/jpeg'/);
  assert.match(source, /this\._basename \+ '\.jpeg'/);
  assert.doesNotMatch(source, /textContent = 'Download OBJ \+ MTL'/);
  assert.doesNotMatch(source, /textContent = 'Download GLB'/);
});

test('the page defines desktop, large-mobile, and small-mobile layouts', async () => {
  const html = await readFile(new URL('./donut-shop-standalone.html', import.meta.url), 'utf8');
  const templateText = html.match(
    /<script type="__bundler\/template">\s*([\s\S]*?)\s*<\/script>/,
  )?.[1];
  assert.ok(templateText, 'bundle template is present');

  const template = JSON.parse(templateText);
  assert.match(template, /name="viewport"/);
  assert.match(template, /grid-template-columns: clamp\(320px, 27vw, 380px\)/);
  assert.match(template, /@media \(max-width: 899px\)/);
  assert.match(template, /@media \(max-width: 599px\)/);
  assert.match(template, /@media \(max-width: 379px\)/);
  assert.match(template, /env\(safe-area-inset-bottom\)/);
});
