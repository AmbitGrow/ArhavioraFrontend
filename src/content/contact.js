// WhatsApp click-to-chat (PRA section 19 / XREP-001): a plain wa.me deep link to
// the client-approved business number. The number is configuration, not code:
// VITE_WHATSAPP_NUMBER (digits with country code; approved value 917904654700).
// When it is empty no WhatsApp link is shown anywhere.
export const whatsappUrl = () => {
  const digits = String(import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/\D/g, '');
  return digits.length >= 8 ? `https://wa.me/${digits}` : null;
};

// Business details confirmed by the Product Owner (2026-11-29). Only confirmed
// destinations are listed; unconfigured social and marketplace links are not shown.
export const BUSINESS = {
  name: 'Arhaviora',
  address: '6/102A, Ponnakayal Thottam, Near Indian Oil Petrol Bunk, Erumaikaran Palayam, Sathyamangalam, Erode - 638454',
  email: 'arhaviora@gmail.com',
  phoneDisplay: '+91 79046 54700',
  phoneHref: 'tel:+917904654700',
  instagram: 'https://www.instagram.com/arhaviora/',
  grievanceContact: 'Kiruba',
  // Not displayed until registration verification is confirmed.
  gstin: { value: '33OCHPK6092R1ZK', verified: false },
};
