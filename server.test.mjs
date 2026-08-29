import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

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
