// WhatsApp click-to-chat (PRA section 19 / XREP-001): a plain wa.me deep link to
// the client-approved business number. The number is configuration, not code:
// set VITE_WHATSAPP_NUMBER (international format, e.g. +91XXXXXXXXXX) once the
// client has approved it. Until then no WhatsApp link is shown anywhere.
export const whatsappUrl = () => {
  const digits = String(import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/\D/g, '');
  return digits.length >= 8 ? `https://wa.me/${digits}` : null;
};
