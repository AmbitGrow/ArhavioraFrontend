import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer } from 'vite';

// Renders the real Cart page, so the breadcrumb is checked where it is built.
let server;
let Cart;

before(async () => {
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
  ({ Cart } = await server.ssrLoadModule('/src/pages/Cart/Cart.jsx'));
});

after(() => server.close());

const breadcrumb = (categorySlug) => {
  const item = {
    id: 'item', productVariantId: 'variant', title: 'Pillow', quantity: 1, unitPrice: '10.00', lineTotal: '10.00',
    category: 'New Born Essentials', ...(categorySlug === undefined ? {} : { categorySlug }),
  };
  const cart = { items: [item], giftBoxes: [], total: '10.00' };
  const html = renderToStaticMarkup(
    createElement(MemoryRouter, null, createElement(Cart, { authStatus: 'authenticated', cart }))
  );

  return html.match(/<nav class="cart-breadcrumb".*?<\/nav>/)[0];
};

test('category breadcrumb links by slug and shows the label', () => {
  const nav = breadcrumb('new-born-essentials');
  assert.match(nav, /<a [^>]*href="\/shop\?category=new-born-essentials"[^>]*>New Born Essentials<\/a>/);
  assert.doesNotMatch(nav, /New%20Born/);
});

test('legacy cart entry without a slug shows the category as plain text', () => {
  for (const slug of [undefined, '']) {
    const nav = breadcrumb(slug);
    assert.match(nav, /<span class="cart-bc-link">New Born Essentials<\/span>/);
    assert.doesNotMatch(nav, /\?category=/);
  }
});
