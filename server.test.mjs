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
