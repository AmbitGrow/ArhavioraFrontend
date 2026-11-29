import { useEffect } from 'react';

// Per-page title, meta description, robots directive and canonical URL for this
// client-rendered app. Values come from the page's own content or catalogue data.
//
// Indexing is opt-in per deployment: only a build with VITE_ALLOW_INDEXING=true
// (production on the approved arhaviora.com domain) emits "index, follow".
// Staging and local builds are "noindex, nofollow" on every page.
// VITE_SITE_URL (e.g. https://arhaviora.com) enables canonical URLs.

export const SITE_NAME = 'Arhaviora';
// Website Content Handoff v2.0, p.2 (About, first sentence).
export const DEFAULT_DESCRIPTION =
  'Arhaviora is an online store for baby essentials and thoughtful gifts.';

const INDEXING_ALLOWED = import.meta.env.VITE_ALLOW_INDEXING === 'true';
const SITE_URL = String(import.meta.env.VITE_SITE_URL || '').replace(/\/+$/, '');

const setMeta = (name, content) => {
  let el = document.head.querySelector(`meta[name="${name}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('name', name);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
};

const setCanonical = (href) => {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!href) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
};

export const clip = (text = '', max = 160) => {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
};

// noindex: private or transactional pages (account, cart, checkout, orders,
// admin, auth, not found) must never be indexed.
export const useSeo = ({ title, description, noindex = false } = {}) => {
  useEffect(() => {
    const indexable = INDEXING_ALLOWED && !noindex;
    document.title = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} | Baby Essentials & Gifts`;
    setMeta('description', clip(description || DEFAULT_DESCRIPTION));
    setMeta('robots', indexable ? 'index, follow' : 'noindex, nofollow');
    setCanonical(indexable && SITE_URL ? `${SITE_URL}${window.location.pathname}` : null);
  }, [title, description, noindex]);
};

export default useSeo;
