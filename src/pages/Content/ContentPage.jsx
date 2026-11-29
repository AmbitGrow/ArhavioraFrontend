import React from 'react';
import { Link } from 'react-router-dom';
import { NotFound } from '../NotFound/NotFound';
import { PAGES, POLICY_EFFECTIVE_DATE, POLICY_GROUP } from '../../content/pages';
import '../Checkout/Checkout.css';
import './ContentPage.css';
import { useSeo } from '../../hooks/useSeo';
import { PURCHASING_ENABLED, PURCHASING_POLICY_NOTICE } from '../../config/release';

// Inline markup used by src/content/pages.js: [text](href) and **bold**.
// Internal paths use the router; mailto:, tel: and https: are plain anchors
// (https opens in a new tab).
const TOKEN = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*/g;

export const renderInline = (text) => {
  const out = [];
  let last = 0;
  let match;
  TOKEN.lastIndex = 0;
  while ((match = TOKEN.exec(text))) {
    if (match.index > last) out.push(text.slice(last, match.index));
    const key = `${match.index}`;
    if (match[3]) {
      out.push(<strong key={key}>{match[3]}</strong>);
    } else {
      const [, label, href] = match;
      if (href.startsWith('/')) out.push(<Link key={key} to={href}>{label}</Link>);
      else if (href.startsWith('https:')) out.push(<a key={key} href={href} target="_blank" rel="noopener noreferrer">{label}</a>);
      else out.push(<a key={key} href={href}>{label}</a>);
    }
    last = TOKEN.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
};

// Plain text (links and bold markers removed) for meta descriptions.
export const plainText = (text = '') => text.replace(TOKEN, (_, label, _href, bold) => label || bold);

export const ContentPage = ({ page }) => {
  const content = PAGES[page];
  useSeo({
    title: content?.title,
    description: plainText((content?.intro || content?.sections?.[0]?.body || []).join(' ')),
    noindex: !content,
  });

  if (!content) return <NotFound />;

  return (
    <div className="status-page">
      <article className="checkout-summary-panel content-links" aria-labelledby="content-heading">
        <h1 id="content-heading" className="checkout-summary-heading">{content.title}</h1>
        {content.effectiveDate && POLICY_EFFECTIVE_DATE && (
          <p className="checkout-item-meta">Effective date: {POLICY_EFFECTIVE_DATE}</p>
        )}
        {content.purchasing && !PURCHASING_ENABLED && (
          <p className="checkout-payment-unavailable" role="note" style={{ marginTop: 12, fontSize: 14, color: '#7A7770' }}>
            {PURCHASING_POLICY_NOTICE}
          </p>
        )}
        {content.policyGroup && (
          <nav className="checkout-item-meta" aria-label={POLICY_GROUP.name}>
            Part of our {POLICY_GROUP.name} Policy:{' '}
            {POLICY_GROUP.links.map((l, i) => (
              <React.Fragment key={l.to}>
                {i > 0 && ' · '}
                <Link to={l.to}>{l.label}</Link>
              </React.Fragment>
            ))}
          </nav>
        )}
        {content.intro?.map((paragraph) => (
          <p key={paragraph} className="checkout-delivery-line">{renderInline(paragraph)}</p>
        ))}
        {content.sections.map((section) => (
          <section key={section.heading} className="checkout-summary-card">
            <h2 className="checkout-card-label">{section.heading}</h2>
            {section.body.map((paragraph) => (
              <p key={paragraph} className="checkout-delivery-line">{renderInline(paragraph)}</p>
            ))}
          </section>
        ))}
      </article>
    </div>
  );
};

export default ContentPage;
