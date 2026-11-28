// Storefront page content. Only text backed by an approved source is written
// here. Pages whose final copy is client-supplied stay `pending` until that copy
// is provided; nothing is invented for them (legal wording, business details or
// product claims).
//
// Sources: Arhaviora MVP Product Requirements Authority (PRA) on backend develop.

export const PAGES = {
  shipping: {
    title: 'Shipping Policy',
    // PRA section 9 (Shipping), 13 (Delivery), 12 (Cancellation, Returns and
    // Exchanges) and 4 (Personalization).
    sections: [
      {
        heading: 'Shipping',
        body: ['Shipping is free on all orders. There is no minimum order value.'],
      },
      {
        heading: 'Delivery times',
        body: [
          'Standard orders: 5–7 business days.',
          "Personalized orders (with a baby's name): 7–10 business days.",
        ],
      },
      {
        heading: 'Cancellations',
        body: [
          'You can cancel an order from your account while it is awaiting payment or paid. Once an order is being processed, it can no longer be cancelled.',
        ],
      },
      {
        heading: 'Returns and exchanges',
        body: [
          'Baby products are non-returnable and non-exchangeable.',
          "Please check your baby's name carefully before ordering. A name entered incorrectly at checkout is not a reason for return or exchange.",
        ],
      },
    ],
  },
  about: { title: 'About Arhaviora', pending: true },
  privacy: { title: 'Privacy Policy', pending: true },
  terms: { title: 'Terms and Conditions', pending: true },
};
