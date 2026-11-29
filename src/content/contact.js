// WhatsApp click-to-chat (PRA section 19 / XREP-001): a plain wa.me deep link to
// the client-approved business number. The number is configuration, not code:
// VITE_WHATSAPP_NUMBER (digits with country code; approved value 917904654700).
// When it is empty no WhatsApp link is shown anywhere.
export const whatsappUrl = () => {
  const digits = String(import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/\D/g, '');
  return digits.length >= 8 ? `https://wa.me/${digits}` : null;
};

// Business details from the Website Content Handoff v2.0 (29 Nov 2026), p.1–2.
// Only confirmed destinations are listed; unconfigured social and marketplace
// links are not shown. No separate grievance email or phone exists: complaints
// go to Kiruba through the support channels below.
export const BUSINESS = {
  name: 'Arhaviora',
  address: '6/102A, Ponnakayal Thottam, Near Indian Oil Petrol Bunk, Erumaikaran Palayam, Sathyamangalam, Erode - 638454',
  email: 'arhaviora@gmail.com',
  phoneDisplay: '+91 79046 54700',
  phoneHref: 'tel:+917904654700',
  whatsappDisplay: '+91 79046 54700',
  instagram: 'https://www.instagram.com/arhaviora/',
  instagramHandle: '@arhaviora',
  website: 'arhaviora.com',
  grievanceContact: 'Kiruba',
  // Not displayed or shipped until GST registration is verified (Website Content
  // Handoff v2.0): set the value and `verified: true` together at that point.
  // Keeping the unverified number out of source keeps it out of the public bundle.
  gstin: { value: null, verified: false },
};
