import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

let server;
let CategoryRow;
let api;

before(async () => {
  server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' });
  ({ CategoryRow } = await server.ssrLoadModule('/src/pages/Admin/AdminCategories.jsx'));
  api = await server.ssrLoadModule('/src/services/api/admin.js');
});
after(() => server.close());

const row = (isActive) =>
  renderToStaticMarkup(
    React.createElement(
      'table',
      null,
      React.createElement(
        'tbody',
        null,
        React.createElement(CategoryRow, {
          category: { id: 'c1', name: 'Gifts', slug: 'gifts', isActive, displayOrder: 0 },
        })
      )
    )
  );

test('an active category offers Deactivate', () => {
  const html = row(true);
  assert.match(html, />Deactivate</);
  assert.doesNotMatch(html, />Reactivate<|Inactive/);
});

test('an inactive category is labelled and offers Reactivate', () => {
  const html = row(false);
  assert.match(html, />Reactivate</);
  assert.match(html, /Inactive/);
});

test('the status wrapper sends PATCH /categories/:id/status with a boolean', async () => {
  const { api: client } = await server.ssrLoadModule('/src/services/api/client.js');
  const original = client.patch;
  const calls = [];
  client.patch = async (...args) => calls.push(args);
  try {
    await api.setCategoryActive('c1', false);
  } finally {
    client.patch = original;
  }
  assert.deepEqual(calls, [['/categories/c1/status', { isActive: false }]]);
});
