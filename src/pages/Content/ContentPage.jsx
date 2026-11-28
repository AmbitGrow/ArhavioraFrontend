import React from 'react';
import { StatusPanel } from '../../components/StatusPanel/StatusPanel';
import { PAGES } from '../../content/pages';
import '../Checkout/Checkout.css';
import { useSeo } from '../../hooks/useSeo';

// Renders an approved content page, or a clear "being finalised" state when the
// client-supplied copy is not available yet.
export const ContentPage = ({ page }) => {
  const content = PAGES[page];
  useSeo({
    title: content?.title,
    description: content?.sections?.[0]?.body?.join(' '),
    noindex: !content || Boolean(content.pending), // placeholder pages are not indexed
  });

  if (!content || content.pending) {
    return (
      <div className="status-page">
        <StatusPanel
          title={content?.title || 'Page'}
          actions={[
            { label: 'Contact us', to: '/contact' },
            { label: 'Continue Shopping', to: '/shop', outline: true },
          ]}
        >
          This page is being finalised and will be available soon. If you have a question in the meantime, please contact us.
        </StatusPanel>
      </div>
    );
  }

  return (
    <div className="status-page">
      <article className="checkout-summary-panel" aria-labelledby="content-heading">
        <h1 id="content-heading" className="checkout-summary-heading">{content.title}</h1>
        {content.sections.map((section) => (
          <section key={section.heading} className="checkout-summary-card">
            <h2 className="checkout-card-label">{section.heading}</h2>
            {section.body.map((paragraph) => (
              <p key={paragraph} className="checkout-delivery-line">{paragraph}</p>
            ))}
          </section>
        ))}
      </article>
    </div>
  );
};

export default ContentPage;
