import React, { useRef, useState } from 'react';
import { Input } from '../../components/Input/Input';
import { submitContact } from '../../services/api/contact';
import { toApiError } from '../../services/api/errors';
import { E164 } from '../../services/api/addresses';
import { BUSINESS, whatsappUrl } from '../../content/contact';
import '../Checkout/Checkout.css';
import { useSeo } from '../../hooks/useSeo';

const LIMITS = { name: 100, subject: 150, message: 2000 };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMPTY = { name: '', email: '', phone: '', subject: '', message: '' };

// Mirrors the backend schema so most mistakes are caught before sending; the
// backend still validates and its field errors are shown when returned.
const validate = (form) => {
  const errors = {};
  if (!form.name.trim()) errors.name = 'Please enter your name.';
  if (!EMAIL.test(form.email.trim())) errors.email = 'Please enter a valid email address.';
  if (form.phone.trim() && !E164.test(form.phone.trim())) {
    errors.phone = 'Use international format, e.g. +919876543210.';
  }
  if (!form.subject.trim()) errors.subject = 'Please enter a subject.';
  if (!form.message.trim()) errors.message = 'Please enter a message.';
  return errors;
};

export const Contact = () => {
  useSeo({ title: 'Contact us', description: 'Send a message to Arhaviora.' });
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ state: 'idle', message: '' }); // idle | sending | sent | error
  const inFlight = useRef(false);
  const whatsapp = whatsappUrl();

  const set = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (inFlight.current) return;
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    inFlight.current = true;
    setStatus({ state: 'sending', message: '' });
    try {
      await submitContact({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      setForm(EMPTY);
      setStatus({ state: 'sent', message: 'Thank you. Your message has been sent.' });
    } catch (err) {
      const apiError = toApiError(err);
      setErrors(apiError.fieldErrors);
      setStatus({
        state: 'error',
        message:
          apiError.status === 429
            ? 'Too many requests. Please wait a moment and try again.'
            : apiError.isNetworkError || apiError.status >= 500
              ? "We couldn't send your message. Please try again later."
              : apiError.message,
      });
    } finally {
      inFlight.current = false;
    }
  };

  const sending = status.state === 'sending';

  return (
    <div className="status-page">
      <section className="checkout-summary-panel" aria-labelledby="contact-heading">
        <h1 id="contact-heading" className="checkout-summary-heading">Contact us</h1>
        {whatsapp && (
          <p className="checkout-delivery-line">
            Prefer WhatsApp?{' '}
            <a href={whatsapp} target="_blank" rel="noopener noreferrer">Chat with us on WhatsApp</a>
          </p>
        )}

        <address className="checkout-summary-card" style={{ fontStyle: 'normal' }} aria-label="Contact details">
          <span className="checkout-card-label">{BUSINESS.name}</span>
          <p className="checkout-delivery-line">{BUSINESS.address}</p>
          <p className="checkout-delivery-line">
            Email: <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a>
          </p>
          <p className="checkout-delivery-line">
            Phone: <a href={BUSINESS.phoneHref}>{BUSINESS.phoneDisplay}</a>
          </p>
          <p className="checkout-delivery-line">
            Instagram: <a href={BUSINESS.instagram} target="_blank" rel="noopener noreferrer">@arhaviora</a>
          </p>
          <p className="checkout-delivery-line">Grievance contact: {BUSINESS.grievanceContact}</p>
        </address>

        <form className="checkout-summary-card" onSubmit={handleSubmit} noValidate>
          <Input label="Name" value={form.name} onChange={set('name')} error={errors.name} maxLength={LIMITS.name} autoComplete="name" disabled={sending} required />
          <Input label="Email" type="email" value={form.email} onChange={set('email')} error={errors.email} autoComplete="email" disabled={sending} required />
          <Input label="Phone (optional)" type="tel" value={form.phone} onChange={set('phone')} error={errors.phone} placeholder="+919876543210" autoComplete="tel" disabled={sending} />
          <Input label="Subject" value={form.subject} onChange={set('subject')} error={errors.subject} maxLength={LIMITS.subject} disabled={sending} required />

          <div className="input-field-group">
            <label className="input-field-label" htmlFor="contact-message">Message</label>
            <div className={`input-field-wrapper ${errors.message ? 'has-error' : ''}`} style={{ height: 'auto' }}>
              <textarea
                id="contact-message"
                className="input-native-control"
                rows={6}
                value={form.message}
                onChange={set('message')}
                maxLength={LIMITS.message}
                disabled={sending}
                aria-invalid={errors.message ? true : undefined}
                aria-describedby={errors.message ? 'contact-message-error' : undefined}
                style={{ resize: 'vertical', padding: '10px 0' }}
                required
              />
            </div>
            {errors.message && <span className="input-field-error" id="contact-message-error" role="alert">{errors.message}</span>}
          </div>

          {status.message && (
            <p
              role={status.state === 'error' ? 'alert' : 'status'}
              className="checkout-payment-unavailable"
              style={{ marginTop: 12, fontSize: 13, color: status.state === 'error' ? '#9A3644' : '#2E7D32' }}
            >
              {status.message}
            </p>
          )}

          <button type="submit" className="checkout-continue-btn" disabled={sending}>
            {sending ? 'SENDING…' : 'SEND MESSAGE'}
          </button>
        </form>
      </section>
    </div>
  );
};

export default Contact;
