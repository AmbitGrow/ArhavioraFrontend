import React, { useRef, useState } from 'react';
import { useAsync } from '../../hooks/useAsync';
import { getCustomer, listCustomers, reactivateCustomer, suspendCustomer } from '../../services/api/admin';
import { Loading, Message, Pager, customerName, errorText, formatDateTime, statusText } from './adminShared';

// Customer Management (CUST): list/search, detail, suspend and reactivate only.
// No deletion, impersonation, role or password administration (PRA 18.3).

const CustomerDetail = ({ id, onChanged }) => {
  const state = useAsync(() => getCustomer(id), [id]);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const inFlight = useRef(false);

  const act = async (customer) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    const suspending = customer.status === 'ACTIVE';
    try {
      await (suspending ? suspendCustomer(id) : reactivateCustomer(id));
      setMessage({ ok: true, text: suspending ? 'Customer suspended.' : 'Customer reactivated.' });
      onChanged();
    } catch (e) {
      setMessage({ ok: false, text: errorText(e) });
    } finally {
      inFlight.current = false;
      setBusy(false);
      setConfirming(false);
      state.reload();
    }
  };

  return (
    <Loading state={state} label="Loading customer…">
      {({ customer }) => (
        <div>
          <p><strong>{customerName(customer)}</strong> · {customer.email}</p>
          <p className="admin-muted">
            Phone: {customer.phone || '—'} · Status: {statusText(customer.status)} · Joined {formatDateTime(customer.createdAt)}
          </p>
          <Message value={message} />
          {!confirming ? (
            <button type="button" className="admin-btn is-outline" disabled={busy} onClick={() => setConfirming(true)}>
              {customer.status === 'ACTIVE' ? 'Suspend customer' : 'Reactivate customer'}
            </button>
          ) : (
            <div className="admin-actions" role="alertdialog" aria-label="Confirm customer status change">
              <span className="admin-msg">
                {customer.status === 'ACTIVE' ? 'Suspend this customer? They will not be able to use their account.' : 'Reactivate this customer?'}
              </span>
              <button type="button" className="admin-btn" disabled={busy} onClick={() => act(customer)}>{busy ? 'Saving…' : 'Confirm'}</button>
              <button type="button" className="admin-btn is-outline" disabled={busy} onClick={() => setConfirming(false)}>Back</button>
            </div>
          )}
        </div>
      )}
    </Loading>
  );
};

export const AdminCustomers = () => {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState({ search: '', status: '' });
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const state = useAsync(() => listCustomers({ ...query, page, limit: 20 }), [query.search, query.status, page]);

  return (
    <div className="admin-card">
      <h2>Customers</h2>
      <form
        className="admin-filters"
        onSubmit={(e) => {
          e.preventDefault();
          setQuery((q) => ({ ...q, search: search.trim() }));
          setPage(1);
        }}
      >
        <label>Search<input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or email" /></label>
        <label>Status
          <select value={query.status} onChange={(e) => { setQuery((q) => ({ ...q, status: e.target.value })); setPage(1); }}>
            <option value="">All</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option>
          </select>
        </label>
        <button type="submit" className="admin-btn">Search</button>
      </form>
      <Loading state={state}>
        {(d) =>
          d.customers.length === 0 ? (
            <p className="admin-muted">No customers found.</p>
          ) : (
            <>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>Name</th><th>Email</th><th>Status</th><th>Joined</th><th /></tr></thead>
                  <tbody>
                    {d.customers.map((c) => (
                      <React.Fragment key={c.id}>
                        <tr>
                          <td>{customerName(c)}</td><td>{c.email}</td>
                          <td><span className="admin-badge">{statusText(c.status)}</span></td>
                          <td>{formatDateTime(c.createdAt)}</td>
                          <td><button type="button" className="admin-btn is-outline" onClick={() => setOpen(open === c.id ? null : c.id)}>{open === c.id ? 'Close' : 'View'}</button></td>
                        </tr>
                        {open === c.id && (
                          <tr><td colSpan={5}><CustomerDetail id={c.id} onChanged={state.reload} /></td></tr>
                        )}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager pagination={d.pagination} onPage={setPage} />
            </>
          )
        }
      </Loading>
    </div>
  );
};

export default AdminCustomers;
