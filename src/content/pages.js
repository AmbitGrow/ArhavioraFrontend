// Storefront page content.
//
// Source: "Arhaviora website content — Final content handoff to Saravanan",
// Implementation Handoff v2.0 (29 Nov 2026), pages 2–5 (storefront copy, used
// verbatim). Pages 1 and 6 of the handoff are internal and are not published.
// The single "Shipping, Cancellation, Returns & Exchanges" policy (handoff p.5)
// is distributed across the existing /shipping, /cancellation and /returns routes;
// each of those pages links to the other two.
//
// Inline links use [text](href): internal paths, mailto:, tel: or https:.
//
// `purchasing: true` marks pages describing ordering, payment, cancellation or
// refunds: while purchasing is disabled (config/release.js) ContentPage shows a
// browsing-only notice above them. The approved wording itself is unchanged.
//
// POLICY_EFFECTIVE_DATE must be set to the actual production publication date
// (handoff p.1/p.6). It is not invented here; while null, no date is shown.
export const POLICY_EFFECTIVE_DATE = null;

const ADDRESS =
  '6/102A, Ponnakayal Thottam, Near Indian Oil Petrol Bunk, Erumaikaran Palayam, Sathyamangalam, Erode - 638454';
const EMAIL = '[arhaviora@gmail.com](mailto:arhaviora@gmail.com)';
const PHONE = '[+91 79046 54700](tel:+917904654700)';
const WHATSAPP = '[+91 79046 54700](https://wa.me/917904654700)';

export const POLICY_GROUP = {
  name: 'Shipping, Cancellation, Returns & Exchanges',
  links: [
    { to: '/shipping', label: 'Shipping and delivery' },
    { to: '/cancellation', label: 'Cancellation and prepaid refunds' },
    { to: '/returns', label: 'Returns, exchanges and complaints' },
  ],
};

export const PAGES = {
  // Handoff p.2
  about: {
    title: 'About Arhaviora',
    sections: [
      {
        heading: 'Welcome to Arhaviora',
        body: [
          'Arhaviora is an online store for baby essentials and thoughtful gifts. Our collections bring together everyday newborn essentials and gift options for families welcoming a little one, celebrating a baby shower or preparing for the early months of parenthood.',
        ],
      },
      {
        heading: 'Everyday essentials, thoughtful gifting',
        body: [
          'Explore baby clothing, bathing and care essentials, and other products selected for your baby’s everyday routine. Browse our collections by product and available options, or create a gift box by choosing the items you would like to include.',
        ],
      },
      {
        heading: 'Your shopping experience',
        body: [
          'We aim to make shopping for baby essentials and gifts straightforward. Product details, available variants and prices are shown on the website, and you can review your selections before checkout.',
        ],
      },
      {
        heading: 'Stay connected',
        body: [
          'Have a question about an item or need help with an order? Get in touch using our [Contact page](/contact) or [WhatsApp](https://wa.me/917904654700). Follow [@arhaviora](https://www.instagram.com/arhaviora/) on Instagram for updates from Arhaviora.',
        ],
      },
    ],
  },

  // Handoff p.3
  privacy: {
    title: 'Privacy Policy',
    effectiveDate: true,
    intro: [
      'Arhaviora ("we", "us", "our") respects your privacy and processes customer information to operate the Arhaviora online store.',
    ],
    sections: [
      {
        heading: 'Information we collect',
        body: [
          'When you browse, register, place an order or contact us, we may collect your name, email, phone number, account details, shipping and billing addresses, order and product selections, baby-name personalization where applicable, enquiry messages, and payment references and status. Technical logs, cookies and session information may also be processed for security and service operation.',
        ],
      },
      {
        heading: 'How we use information',
        body: [
          'We use information to operate accounts, authenticate sessions, process and fulfil orders, arrange delivery, retain purchase history, send confirmations, respond to enquiries, prevent misuse, maintain the website and meet applicable legal, accounting and business obligations.',
        ],
      },
      {
        heading: 'Payment processing',
        body: [
          'Online payments are processed through Razorpay. Arhaviora does not store card security codes (CVV/CVC). Razorpay handles payment information entered through its checkout under its own policies; Arhaviora uses transaction references and verified payment states to manage orders.',
        ],
      },
      {
        heading: 'Personalization and order records',
        body: [
          'For eligible products, a customer-provided baby name may be used to prepare the requested item. Historical order records may retain the purchased products, variants, personalization, prices and shipping/billing details used at checkout. Please provide a child’s information only when you are entitled to do so.',
        ],
      },
      {
        heading: 'Contact channels and service providers',
        body: [
          'Website, email and WhatsApp enquiries may be used to respond to you. Relevant information may be shared with hosting, payment, email and fulfilment providers as necessary to operate the store. We do not sell customer personal information. External social or messaging links are subject to the relevant service’s own privacy policies.',
        ],
      },
      {
        heading: 'Cookies, security and retention',
        body: [
          'We use essential session cookies and technical measures for authentication, session continuity and security. We take reasonable steps to protect information, but no online service can guarantee absolute security. Records may be retained as necessary for operations, legal obligations, accounting, fraud prevention and dispute handling.',
        ],
      },
      {
        heading: 'Your enquiries and policy changes',
        body: [
          'Contact us to request information, correction or other applicable privacy rights, subject to applicable law and required record retention. We may update this policy; the latest version will be available on the website.',
        ],
      },
      {
        heading: 'Privacy contact',
        body: [`Arhaviora | ${ADDRESS}`, `${EMAIL} | ${PHONE}`],
      },
    ],
  },

  // Handoff p.4
  terms: {
    title: 'Terms & Conditions',
    effectiveDate: true,
    purchasing: true,
    intro: [
      'Welcome to Arhaviora. These terms govern use of the Arhaviora website and purchases through the online store, subject to applicable law.',
    ],
    sections: [
      {
        heading: 'Products and availability',
        body: [
          'We aim to present accurate names, images, descriptions, prices and variants. Screen settings, photography or packaging may cause minor visual differences. Product availability and price may be revalidated at checkout. Adding an item to the cart does not reserve stock. Nothing in these terms limits rights relating to goods that do not match their description.',
        ],
      },
      {
        heading: 'Customer accounts',
        body: [
          'Cart, checkout, wishlist, saved addresses and order history are available to signed-in customers. Please provide accurate details and protect your account credentials.',
        ],
      },
      {
        heading: 'Prices and payment',
        body: [
          'Prices are displayed in Indian rupees and are tax-inclusive under the current store configuration. Shipping is free and the total payable is confirmed at checkout. Cash on Delivery is not offered. Online payments are processed by Razorpay and are subject to verified provider confirmation.',
        ],
      },
      {
        heading: 'Personalized products',
        body: [
          'Where specifically offered, baby-name personalization is optional. Character limits and charges are displayed for eligible products. Check the spelling and submitted text before ordering. Customer-entered personalization errors are not ordinary return or exchange reasons, subject to applicable law.',
        ],
      },
      {
        heading: 'Gift Boxes',
        body: [
          'Gift boxes contain one or more selected products. Their price is based on the selected product variants and any eligible personalization, multiplied by the gift box quantity. There is no separate gift-box packaging charge.',
        ],
      },
      {
        heading: 'Shipping, cancellation and returns',
        body: [
          'Delivery estimates and eligible cancellation/refund arrangements are described in the [Shipping, Cancellation, Returns & Exchanges Policy](/shipping). Ordinary discretionary returns, exchanges and replacements are not offered. Verified complaints may qualify for refunds or other remedies required by law. Non-excludable consumer rights remain unaffected.',
        ],
      },
      {
        heading: 'Website content and availability',
        body: [
          'Arhaviora branding, original content and designs may not be commercially reproduced without permission. Third-party trademarks remain with their respective owners. Website maintenance may temporarily interrupt availability.',
        ],
      },
      {
        heading: 'Updates, governing law and contact',
        body: [
          'Terms may be revised to reflect operational or legal changes. Applicable Indian law governs these terms. Nothing in these terms restricts access to remedies or forums available under applicable law.',
          `Arhaviora | ${ADDRESS}`,
          `${EMAIL} | ${PHONE}`,
        ],
      },
    ],
  },

  // Handoff p.5 — "Shipping and delivery"
  shipping: {
    title: 'Shipping Policy',
    policyGroup: true,
    effectiveDate: true,
    purchasing: true,
    sections: [
      {
        heading: 'Shipping and delivery',
        body: [
          'Shipping is free on all orders with no minimum order value. Estimated delivery is 5–7 business days for standard orders and 7–10 business days for eligible personalized orders. Location, holidays, courier operations and circumstances beyond reasonable control may affect estimates. Tracking information may be provided when available.',
        ],
      },
    ],
  },

  // Handoff p.5 — "Cancellation eligibility" and "Prepaid refunds"
  cancellation: {
    title: 'Cancellation Policy',
    policyGroup: true,
    effectiveDate: true,
    purchasing: true,
    sections: [
      {
        heading: 'Cancellation eligibility',
        body: [
          'A cancellation request may be considered before processing begins, while the order is awaiting payment or paid. Once processing or a later fulfilment stage begins, ordinary cancellation is unavailable. Where payment is pending or under verification, contact support for assistance; we must confirm payment status and cancellation eligibility before completing the request. Mandatory consumer rights remain unaffected.',
        ],
      },
      {
        heading: 'Prepaid refunds',
        body: [
          'For an eligible accepted cancellation involving a confirmed prepaid payment, the applicable refund will be processed through Razorpay. Refund timing depends on payment-provider and banking processes and applicable legal requirements. Contact support if payment or refund status is unclear.',
        ],
      },
    ],
  },

  // Handoff p.5 — "Returns, exchanges and replacements", "Damaged, defective,
  // missing or incorrect products" and "Grievance redressal"
  returns: {
    title: 'Returns and Refund Policy',
    policyGroup: true,
    effectiveDate: true,
    purchasing: true,
    sections: [
      {
        heading: 'Returns, exchanges and replacements',
        body: [
          'Due to baby product hygiene and safety considerations, routine change-of-mind returns, exchanges and replacements are not offered. Please check sizes, variants, quantities and personalization before ordering. This does not exclude remedies required by law for damaged, defective, missing, incorrect, misdescribed or qualifying late-delivered products.',
        ],
      },
      {
        heading: 'Damaged, defective, missing or incorrect products',
        body: [
          'Contact our support team with your order reference, a description of the issue and reasonable supporting evidence, such as photographs where available and relevant. We will review the complaint and provide an applicable refund upon verification. Routine replacement is not offered; any other remedy required by law remains available. Evidence requirements will be reasonable and appropriate to the issue.',
        ],
      },
      {
        heading: 'Grievance redressal',
        body: [
          'Customer complaints will be acknowledged within 48 hours and resolved within one month of receipt. A complaint reference will be provided for tracking. Contact Kiruba via the customer support channels below.',
          `**Support:** ${EMAIL} | ${PHONE}`,
          `**WhatsApp:** ${WHATSAPP}`,
          `**Business address:** ${ADDRESS}`,
        ],
      },
    ],
  },
};
