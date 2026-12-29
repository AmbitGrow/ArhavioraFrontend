import React, { useRef, useState } from 'react';
import { useAsync } from '../../hooks/useAsync';
import { createCategory, listAdminCategories, setCategoryActive, updateCategory } from '../../services/api/admin';
import { Loading, Message, Pager, errorText } from './adminShared';

// Categories (CAT): create (name 2-100, description <= 1000, parent, display
// order), rename / describe and activate / deactivate. Lists active and inactive
// categories. The backend has no category reorder route.

export const CategoryRow = ({ category, parentName, onSaved, onStatusChanged }) => {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: category.name, description: category.description || '' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const inFlight = useRef(false);

  const save = async () => {
    if (inFlight.current) return;
    const body = {};
    if (form.name.trim() !== category.name) body.name = form.name.trim();
    if (form.description.trim() !== (category.description || '')) body.description = form.description.trim() || null;
    if (!Object.keys(body).length) {
      setEditing(false);
      return;
    }
    inFlight.current = true;
    setBusy(true);
    try {
      await updateCategory(category.id, body);
      setMessage({ ok: true, text: 'Category saved.' });
      setEditing(false);
      onSaved();
    } catch (e) {
      setMessage({ ok: false, text: errorText(e) });
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  const toggleActive = async () => {
    const question = category.isActive
      ? `Deactivate "${category.name}"? The category and its products will be hidden from the store and cannot be bought. Subcategories keep their own status.`
      : `Reactivate "${category.name}"? The category and its active products will be visible in the store again.`;
    if (inFlight.current || !window.confirm(question)) return;
    inFlight.current = true;
    setBusy(true);
    setMessage(null);
    try {
      await setCategoryActive(category.id, !category.isActive);
      onStatusChanged(`"${category.name}" ${category.isActive ? 'deactivated' : 'reactivated'}.`);
    } catch (e) {
      setMessage({ ok: false, text: errorText(e) });
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  return (
    <tr>
      <td>
        {editing ? <input value={form.name} maxLength={100} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} aria-label="Category name" /> : category.name}
        <br /><span className="admin-muted">{[category.slug, !category.isActive && 'Inactive'].filter(Boolean).join(' · ')}</span>
      </td>
      <td>{parentName || '—'}</td>
      <td>
        {editing ? (
          <textarea rows={2} value={form.description} maxLength={1000} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} aria-label="Category description" />
        ) : (
          category.description || <span className="admin-muted">—</span>
        )}
      </td>
      <td>{category.displayOrder}</td>
      <td>
        <div className="admin-actions">
          {editing ? (
            <>
              <button type="button" className="admin-btn" disabled={busy || form.name.trim().length < 2} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
              <button type="button" className="admin-btn is-outline" disabled={busy} onClick={() => setEditing(false)}>Cancel</button>
            </>
          ) : (
            <>
              <button type="button" className="admin-btn is-outline" disabled={busy} onClick={() => setEditing(true)}>Edit</button>
              <button type="button" className="admin-btn is-outline" disabled={busy} onClick={toggleActive}>
                {category.isActive ? 'Deactivate' : 'Reactivate'}
              </button>
            </>
          )}
        </div>
        <Message value={message} />
      </td>
    </tr>
  );
};

export const AdminCategories = () => {
  const [page, setPage] = useState(1);
  const state = useAsync(() => listAdminCategories({ page, limit: 50 }), [page]);
  const all = state.data?.categories || [];
  const [form, setForm] = useState({ name: '', description: '', parentId: '', displayOrder: '' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  // Held here because a changed row remounts when the list reloads.
  const [statusMessage, setStatusMessage] = useState(null);
  const statusChanged = (text) => {
    setStatusMessage({ ok: true, text });
    state.reload();
  };
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const order = form.displayOrder === '' ? null : Number(form.displayOrder);
  const valid = form.name.trim().length >= 2 && (order === null || (Number.isInteger(order) && order >= 0));

  const create = async (e) => {
    e.preventDefault();
    if (busy || !valid) return;
    setBusy(true);
    try {
      await createCategory({
        name: form.name.trim(),
        ...(form.description.trim() ? { description: form.description.trim() } : {}),
        ...(form.parentId ? { parentId: form.parentId } : {}),
        ...(order !== null ? { displayOrder: order } : {}),
      });
      setForm({ name: '', description: '', parentId: '', displayOrder: '' });
      setMessage({ ok: true, text: 'Category created.' });
      state.reload();
    } catch (err) {
      setMessage({ ok: false, text: errorText(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="admin-card">
        <h2>New category</h2>
        <form className="admin-form" onSubmit={create}>
          <label>Name<input value={form.name} maxLength={100} onChange={set('name')} /></label>
          <label>Parent
            <select value={form.parentId} onChange={set('parentId')}>
              <option value="">None (top level)</option>
              {all.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label>Display order (optional)<input type="number" min="0" value={form.displayOrder} onChange={set('displayOrder')} /></label>
          <label className="admin-span">Description (optional)<textarea rows={2} maxLength={1000} value={form.description} onChange={set('description')} /></label>
          <div className="admin-span">
            <Message value={message} />
            <button type="submit" className="admin-btn" disabled={busy || !valid}>{busy ? 'Creating…' : 'Create category'}</button>
          </div>
        </form>
      </div>
      <div className="admin-card">
        <h2>Categories</h2>
        <p className="admin-muted">All categories, including inactive ones. Reordering has no backend endpoint yet.</p>
        <Message value={statusMessage} />
        <Loading state={state}>
          {(d) => (
            <>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>Name</th><th>Parent</th><th>Description</th><th>Order</th><th /></tr></thead>
                  <tbody>
                    {d.categories.map((c) => (
                      <CategoryRow
                        key={`${c.id}:${c.updatedAt}`}
                        category={c}
                        parentName={d.categories.find((p) => p.id === c.parentId)?.name}
                        onSaved={state.reload}
                        onStatusChanged={statusChanged}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager pagination={d.pagination} onPage={setPage} />
            </>
          )}
        </Loading>
      </div>
    </>
  );
};

export default AdminCategories;
