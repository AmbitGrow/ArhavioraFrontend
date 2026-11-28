import { useEffect } from 'react';

// Per-page title, meta description and robots directive for this client-rendered
// app. Values come from the page's own content or catalogue data; nothing here
// sets a canonical URL or absolute links, because no production domain has been
// approved yet.

export const SITE_NAME = 'Arhaviora';
export const DEFAULT_DESCRIPTION =
  'Personalized baby essentials and gift boxes from Arhaviora. Add your baby’s name to selected products.';

const setMeta = (name, content) => {
  let el = document.head.querySelector(`meta[name="${name}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('name', name);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
};

export const clip = (text = '', max = 160) => {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
};

// noindex: private or transactional pages (account, cart, checkout, orders,
// admin, auth, not found) must not be indexed.
export const useSeo = ({ title, description, noindex = false } = {}) => {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} | Personalized Baby Essentials & Gifts`;
    setMeta('description', clip(description || DEFAULT_DESCRIPTION));
    setMeta('robots', noindex ? 'noindex, nofollow' : 'index, follow');
  }, [title, description, noindex]);
};

export default useSeo;
