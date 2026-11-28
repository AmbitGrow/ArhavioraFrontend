import React from 'react';
import { toApiError } from '../../services/api/errors';

export const ADMIN_ROLES = new Set(['ADMIN', 'SUPER_ADMIN']);

export const ORDER_STATUSES = ['PENDING_PAYMENT', 'PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED'];

export const statusText = (status) =>
  String(status || '')
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/^\w/, (c) => c.toUpperCase());

export const formatDateTime = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
};

export const isoDay = (date) => date.toISOString().slice(0, 10);

export const customerName = (c) => [c?.firstName, c?.lastName].filter(Boolean).join(' ') || c?.email || '';

// Backend error -> one line; validation errors list their fields.
export const errorText = (e) => {
  const err = toApiError(e);
  const fields = (err.errors || []).map((x) => (x.field ? `${x.field}: ${x.message}` : x.message));
  return fields.length ? `${err.message} (${fields.join('; ')})` : err.message;
};

export const Message = ({ value }) =>
  value ? (
    <p className={`admin-msg ${value.ok ? 'is-ok' : 'is-error'}`} role={value.ok ? 'status' : 'alert'}>
      {value.text}
    </p>
  ) : null;

export const Pager = ({ pagination, onPage }) => {
  if (!pagination || pagination.totalPages <= 1) return null;
  return (
    <div className="admin-pager">
      <button type="button" className="admin-btn is-outline" disabled={!pagination.hasPreviousPage} onClick={() => onPage(pagination.page - 1)}>
        Previous
      </button>
      <span>
        Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
      </span>
      <button type="button" className="admin-btn is-outline" disabled={!pagination.hasNextPage} onClick={() => onPage(pagination.page + 1)}>
        Next
      </button>
    </div>
  );
};

export const Loading = ({ state, children, label = 'Loading…' }) => {
  if (state.loading && !state.data) return <p className="admin-muted">{label}</p>;
  if (state.error && !state.data) {
    return (
      <div>
        <p className="admin-msg is-error" role="alert">{state.error.message}</p>
        <button type="button" className="admin-btn is-outline" onClick={state.reload}>Try again</button>
      </div>
    );
  }
  return children(state.data);
};
