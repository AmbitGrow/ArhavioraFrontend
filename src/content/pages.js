// Storefront page content. Only text backed by an approved source is written
// here. Pages whose final copy is client-supplied stay `pending` until that copy
// is provided; nothing is invented for them (legal wording, business details or
// product claims).
//
// Sources:
// - Arhaviora MVP Product Requirements Authority (PRA) on backend develop.
// - Product Owner instruction (2026-11-29) on damaged, defective, missing or
//   incorrect products, statutory rights and the grievance contact.
// The client-approved website content document has not been located yet; About,
// Privacy and Terms stay pending, and these pages carry only the facts above.

const contactLine = 'You can reach us through the Contact page, by email at arhaviora@gmail.com or by phone on +91 79046 54700.';

export const PAGES = {
  shipping: {
    title: 'Shipping Policy',
    // PRA section 9 (Shipping) and 13 (Delivery).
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
        heading: 'Cancellations, returns and refunds',
        body: ['See our Cancellation Policy and our Returns and Refund Policy.'],
      },
    ],
  },
  cancellation: {
    title: 'Cancellation Policy',
    // PRA section 12; paid-order self-service cancellation is disabled until
    // refund-first handling exists (backend #463).
    sections: [
      {
        heading: 'When an order can be cancelled',
        body: [
          'An order can be cancelled while it is awaiting payment or after payment, before it is being processed. Once an order is being processed, it can no longer be cancelled.',
        ],
      },
      {
        heading: 'How to cancel',
        body: [
          'An order that is awaiting payment can be cancelled from your account, on the order’s page.',
          `To cancel an order you have already paid for, please contact us. ${contactLine}`,
        ],
      },
    ],
  },
  returns: {
    title: 'Returns and Refund Policy',
    // PRA section 12 and the Product Owner instruction of 2026-11-29.
    sections: [
      {
        heading: 'Returns and exchanges',
        body: [
          'Baby products are non-returnable and non-exchangeable.',
          "Please check your baby's name carefully before ordering. A name entered incorrectly at checkout is not a reason for return or exchange.",
        ],
      },
      {
        heading: 'Damaged, defective, missing or incorrect products',
        body: [
          `If a product arrives damaged or defective, or is missing or incorrect, please contact us. We may ask for reasonable supporting evidence, and applicable refunds are provided after verification. ${contactLine}`,
        ],
      },
      {
        heading: 'Your rights',
        body: ['This policy does not affect your statutory rights as a consumer.'],
      },
      {
        heading: 'Grievances',
        body: [`Grievance contact: Kiruba. ${contactLine}`],
      },
    ],
  },
  about: { title: 'About Arhaviora', pending: true },
  privacy: { title: 'Privacy Policy', pending: true },
  terms: { title: 'Terms and Conditions', pending: true },
};
