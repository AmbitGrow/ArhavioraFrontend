import { api } from './client';

// POST /contact (public). Body is strict: { name (1-100), email, phone? (E.164),
// subject (1-150), message (1-2000) }. A 200 means the backend accepted and
// forwarded the message; delivery failures surface as a generic 500.
export const submitContact = ({ name, email, phone, subject, message }) =>
  api.post('/contact', { name, email, ...(phone ? { phone } : {}), subject, message });
