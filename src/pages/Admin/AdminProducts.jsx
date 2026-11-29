import React, { useRef, useState } from 'react';
import { useAsync } from '../../hooks/useAsync';
import { getProductBySlug, listCategories, listProducts } from '../../services/api/catalogue';
import {
  createProduct,
  createVariant,
  deactivateVariant,
  reactivateVariant,
  updateProduct,
  updateVariant,
} from '../../services/api/admin';
import { formatMoney } from '../../utils/currency';
import { Loading, Message, Pager, errorText } from './adminShared';

// Product Management over the existing PROD contracts: create/update products
// (prices, compare-at, featured, baby-name personalization configuration, SEO
// meta) and create/update/deactivate variants. The backend exposes no admin
// product list, product read, image, inventory or product active-state route,
// so products are found through the public catalogue (active, purchasable only).

const MISSING_CONTRACTS = [
  'an admin product list including inactive products; the public product read omits the product-level compare-at price',
  'product images (upload exists at /media/upload, but nothing attaches an image to a product)',
  'inventory / stock adjustment',
  'product and category activate / deactivate',
];

const parseAttributes = (text) =>
  Object.fromEntries(
    text
      .split(/[;\n]/)
      .map((part) => part.split(/[:=]/))
      .filter(([k, v]) => k?.trim() && v?.trim())
      .map(([k, ...v]) => [k.trim(), v.join(':').trim()])
  );
const attributesText = (attrs) => Object.entries(attrs || {}).map(([k, v]) => `${k}: ${v}`).join('; ');

const emptyProduct = {
  sku: '', name: '', description: '', categoryId: '', price: '', compareAtPrice: '',
  isFeatured: false, isPersonalizable: false, personalizationMaxCharacters: '',
  personalizationBaseCharge: '0', personalizationPricePerCharacter: '0', metaTitle: '', metaDescription: '',
};

// Form -> request body. On update only changed fields are sent; blank optional
// fields mean "unchanged" unless explicitly cleared.
const toBody = (form, initial, { clearCompareAt }) => {
  const body = {};
  const put = (key, value) => {
    if (!initial || initial[key] !== form[key]) body[key] = value;
  };
  put('sku', form.sku.trim());
  put('name', form.name.trim());
  put('description', form.description.trim());
  put('categoryId', form.categoryId);
  put('price', form.price.trim());
  if (clearCompareAt) body.compareAtPrice = null;
  else if (form.compareAtPrice.trim()) put('compareAtPrice', form.compareAtPrice.trim());
  else if (!initial) body.compareAtPrice = null;
  put('isFeatured', form.isFeatured);
  put('isPersonalizable', form.isPersonalizable);
  if (form.isPersonalizable) {
    put('personalizationMaxCharacters', form.personalizationMaxCharacters === '' ? null : Number(form.personalizationMaxCharacters));
    put('personalizationBaseCharge', form.personalizationBaseCharge.trim() || '0');
    put('personalizationPricePerCharacter', form.personalizationPricePerCharacter.trim() || '0');
  } else if (!initial || initial.isPersonalizable) {
    // The backend rejects personalization configuration on non-personalizable products.
    body.personalizationMaxCharacters = null;
    body.personalizationBaseCharge = '0';
    body.personalizationPricePerCharacter = '0';
  }
  // Meta fields are pre-filled from the product read, so clearing one sends null.
  put('metaTitle', form.metaTitle.trim() || null);
  put('metaDescription', form.metaDescription.trim() || null);
  return body;
};

const ProductForm = ({ initial, categories, onSaved, submitLabel }) => {
  const [form, setForm] = useState(initial || emptyProduct);
  const [clearCompareAt, setClearCompareAt] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const inFlight = useRef(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const maxChars = form.personalizationMaxCharacters === '' ? null : Number(form.personalizationMaxCharacters);
  const problems = [];
  if (!initial && (!form.sku.trim() || !form.name.trim() || !form.description.trim() || !form.categoryId || !form.price.trim())) {
    problems.push('SKU, name, description, category and price are required.');
  }
  if (form.isPersonalizable && maxChars !== null && (!Number.isInteger(maxChars) || maxChars <= 0)) {
    problems.push('Maximum characters must be a whole number above 0.');
  }

  const save = async (e) => {
    e.preventDefault();
    if (inFlight.current || problems.length) return;
    const body = toBody(form, initial, { clearCompareAt });
    if (initial && Object.keys(body).length === 0) {
      setMessage({ ok: false, text: 'Nothing has changed.' });
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setMessage(null);
    try {
      const { product } = initial ? await updateProduct(initial.id, body) : await createProduct(body);
      setMessage({ ok: true, text: initial ? 'Product saved.' : `Product "${product.name}" created.` });
      setClearCompareAt(false);
      onSaved(product);
    } catch (err) {
      setMessage({ ok: false, text: errorText(err) });
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  return (
    <form className="admin-form" onSubmit={save}>
      <label>SKU<input value={form.sku} onChange={set('sku')} /></label>
      <label>Name<input value={form.name} onChange={set('name')} /></label>
      <label>Category
        <select value={form.categoryId} onChange={set('categoryId')}>
          <option value="">Choose…</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <label className="admin-span">Description<textarea rows={3} value={form.description} onChange={set('description')} /></label>
      <label>Price (₹, tax-inclusive)<input inputMode="decimal" value={form.price} onChange={set('price')} /></label>
      <label>Compare-at price (₹){initial ? ' — blank keeps current' : ' (optional)'}
        <input inputMode="decimal" value={form.compareAtPrice} onChange={set('compareAtPrice')} disabled={clearCompareAt} />
      </label>
      {initial && (
        <label className="admin-check"><input type="checkbox" checked={clearCompareAt} onChange={(e) => setClearCompareAt(e.target.checked)} />Remove compare-at price</label>
      )}
      <label className="admin-check"><input type="checkbox" checked={form.isFeatured} onChange={set('isFeatured')} />Featured</label>

      <label className="admin-check admin-span"><input type="checkbox" checked={form.isPersonalizable} onChange={set('isPersonalizable')} />Accepts a baby name (personalization)</label>
      {form.isPersonalizable && (
        <>
          <label>Maximum characters<input type="number" min="1" value={form.personalizationMaxCharacters} onChange={set('personalizationMaxCharacters')} /></label>
          <label>Base charge (₹)<input inputMode="decimal" value={form.personalizationBaseCharge} onChange={set('personalizationBaseCharge')} /></label>
          <label>Charge per character (₹)<input inputMode="decimal" value={form.personalizationPricePerCharacter} onChange={set('personalizationPricePerCharacter')} /></label>
          {maxChars === null && (
            <p className="admin-span admin-msg is-error">Without a maximum, customers cannot enter a baby name at checkout.</p>
          )}
        </>
      )}

      <label>Meta title (optional)<input value={form.metaTitle} onChange={set('metaTitle')} /></label>
      <label>Meta description (optional)<input value={form.metaDescription} onChange={set('metaDescription')} /></label>

      <div className="admin-span">
        {problems[0] && <p className="admin-msg is-error">{problems[0]}</p>}
        <Message value={message} />
        <button type="submit" className="admin-btn" disabled={busy || problems.length > 0}>{busy ? 'Saving…' : submitLabel}</button>
      </div>
    </form>
  );
};

const VariantRow = ({ variant, onChanged, onDeactivated }) => {
  const [form, setForm] = useState({ sku: variant.sku, attributes: attributesText(variant.attributes), priceOverride: '', compareAtPriceOverride: '' });
  const [clear, setClear] = useState({ price: false, compare: false });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const inFlight = useRef(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const run = async (request, okText, after) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    try {
      const res = await request();
      setMessage({ ok: true, text: okText });
      after?.(res.variant);
    } catch (err) {
      setMessage({ ok: false, text: errorText(err) });
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  const save = () => {
    const body = {};
    if (form.sku.trim() !== variant.sku) body.sku = form.sku.trim();
    if (form.attributes !== attributesText(variant.attributes)) body.attributes = parseAttributes(form.attributes);
    if (clear.price) body.priceOverride = null;
    else if (form.priceOverride.trim()) body.priceOverride = form.priceOverride.trim();
    if (clear.compare) body.compareAtPriceOverride = null;
    else if (form.compareAtPriceOverride.trim()) body.compareAtPriceOverride = form.compareAtPriceOverride.trim();
    if (!Object.keys(body).length) {
      setMessage({ ok: false, text: 'Nothing has changed.' });
      return;
    }
    run(() => updateVariant(variant.id, body), 'Variant saved.', () => onChanged(`Variant ${body.sku || variant.sku} saved.`));
  };

  return (
    <tr>
      <td><input value={form.sku} onChange={set('sku')} aria-label="Variant SKU" /></td>
      <td><input value={form.attributes} onChange={set('attributes')} placeholder="Size: 0-3m; Colour: Blue" aria-label="Variant attributes" /></td>
      <td>
        <span className="admin-muted">Now {formatMoney(variant.effectiveSellingPrice)}</span><br />
        <input inputMode="decimal" value={form.priceOverride} onChange={set('priceOverride')} placeholder="New price override" disabled={clear.price} aria-label="Price override" />
        <label className="admin-muted"><input type="checkbox" checked={clear.price} onChange={(e) => setClear((c) => ({ ...c, price: e.target.checked }))} /> Use product price</label>
      </td>
      <td>
        <span className="admin-muted">Now {variant.effectiveCompareAtPrice ? formatMoney(variant.effectiveCompareAtPrice) : '—'}</span><br />
        <input inputMode="decimal" value={form.compareAtPriceOverride} onChange={set('compareAtPriceOverride')} placeholder="New compare-at override" disabled={clear.compare} aria-label="Compare-at override" />
        <label className="admin-muted"><input type="checkbox" checked={clear.compare} onChange={(e) => setClear((c) => ({ ...c, compare: e.target.checked }))} /> Use product compare-at</label>
      </td>
      <td>
        <div className="admin-actions">
          <button type="button" className="admin-btn" disabled={busy} onClick={save}>Save</button>
          <button type="button" className="admin-btn is-outline" disabled={busy} onClick={() => run(() => deactivateVariant(variant.id), 'Variant deactivated.', (v) => onDeactivated(v || variant))}>Deactivate</button>
        </div>
        <Message value={message} />
      </td>
    </tr>
  );
};

const NewVariant = ({ productId, onCreated }) => {
  const [form, setForm] = useState({ sku: '', attributes: '', priceOverride: '', compareAtPriceOverride: '' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const attrs = parseAttributes(form.attributes);
  const ready = form.sku.trim() && Object.keys(attrs).length > 0;

  const save = async (e) => {
    e.preventDefault();
    if (busy || !ready) return;
    setBusy(true);
    try {
      await createVariant(productId, {
        sku: form.sku.trim(),
        attributes: attrs,
        ...(form.priceOverride.trim() ? { priceOverride: form.priceOverride.trim() } : {}),
        ...(form.compareAtPriceOverride.trim() ? { compareAtPriceOverride: form.compareAtPriceOverride.trim() } : {}),
      });
      setForm({ sku: '', attributes: '', priceOverride: '', compareAtPriceOverride: '' });
      setMessage({ ok: true, text: 'Variant added.' });
      onCreated();
    } catch (err) {
      setMessage({ ok: false, text: errorText(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="admin-form" onSubmit={save} style={{ marginTop: 12 }}>
      <label>SKU<input value={form.sku} onChange={set('sku')} /></label>
      <label>Attributes (required)<input value={form.attributes} onChange={set('attributes')} placeholder="Size: 0-3m; Colour: Blue" /></label>
      <label>Price override (optional)<input inputMode="decimal" value={form.priceOverride} onChange={set('priceOverride')} /></label>
      <label>Compare-at override (optional)<input inputMode="decimal" value={form.compareAtPriceOverride} onChange={set('compareAtPriceOverride')} /></label>
      <div className="admin-span">
        <Message value={message} />
        <button type="submit" className="admin-btn" disabled={busy || !ready}>{busy ? 'Adding…' : 'Add variant'}</button>
      </div>
    </form>
  );
};

const ProductEditor = ({ listed, categories, onSaved }) => {
  const [slug, setSlug] = useState(listed.slug);
  const state = useAsync(() => getProductBySlug(slug), [slug]);
  // Deactivated variants leave the public detail; keep them here so they can be reactivated this session.
  const [deactivated, setDeactivated] = useState([]);
  const [message, setMessage] = useState(null);
  // Held here: saving reloads the product, which remounts the form.
  const [saveMessage, setSaveMessage] = useState(null);

  return (
    <Loading state={state} label="Loading product…">
      {({ product }) => {
        const initial = {
          ...emptyProduct,
          id: product.id,
          sku: product.sku,
          name: product.name,
          description: product.description || '',
          categoryId: product.categoryId,
          price: product.price ?? listed.price ?? '',
          isFeatured: Boolean(product.isFeatured),
          metaTitle: product.metaTitle || '',
          metaDescription: product.metaDescription || '',
          isPersonalizable: product.isPersonalizable,
          personalizationMaxCharacters: product.personalizationMaxCharacters ?? '',
          personalizationBaseCharge: String(product.personalizationBaseCharge ?? '0'),
          personalizationPricePerCharacter: String(product.personalizationPricePerCharacter ?? '0'),
        };
        return (
          <div>
            <Message value={saveMessage} />
            <ProductForm
              key={JSON.stringify(initial)} // reset only when the backend values change
              initial={initial}
              categories={categories}
              submitLabel="Save product"
              onSaved={(p) => {
                setSaveMessage({ ok: true, text: `Product saved.` });
                onSaved();
                if (p.slug && p.slug !== slug) setSlug(p.slug);
                else state.reload();
              }}
            />
            <h3 style={{ fontSize: 14, margin: '20px 0 8px' }}>Variants (active)</h3>
            <Message value={message} />
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>SKU</th><th>Attributes</th><th>Price</th><th>Compare-at</th><th /></tr></thead>
                <tbody>
                  {product.variants.map((v) => (
                    <VariantRow
                      key={`${v.id}:${v.effectiveSellingPrice}:${v.sku}`}
                      variant={v}
                      onChanged={(text) => {
                        setMessage({ ok: true, text });
                        state.reload();
                      }}
                      onDeactivated={(dv) => {
                        setDeactivated((list) => [...list.filter((x) => x.id !== dv.id), { ...v, ...dv }]);
                        setMessage({ ok: true, text: `Variant ${v.sku} deactivated.` });
                        state.reload();
                      }}
                    />
                  ))}
                </tbody>
              </table>
            </div>
            {deactivated.length > 0 && (
              <>
                <h3 style={{ fontSize: 14, margin: '16px 0 8px' }}>Deactivated this session</h3>
                {deactivated.map((v) => (
                  <div key={v.id} className="admin-actions">
                    <span>{v.sku}</span>
                    <button
                      type="button"
                      className="admin-btn is-outline"
                      onClick={async () => {
                        try {
                          await reactivateVariant(v.id);
                          setDeactivated((list) => list.filter((x) => x.id !== v.id));
                          setMessage({ ok: true, text: `Variant ${v.sku} reactivated.` });
                          state.reload();
                        } catch (err) {
                          setMessage({ ok: false, text: errorText(err) });
                        }
                      }}
                    >
                      Reactivate
                    </button>
                  </div>
                ))}
              </>
            )}
            <h3 style={{ fontSize: 14, margin: '20px 0 0' }}>Add a variant</h3>
            <NewVariant productId={product.id} onCreated={state.reload} />
          </div>
        );
      }}
    </Loading>
  );
};

export const AdminProducts = () => {
  const categoriesState = useAsync(() => listCategories({ limit: 100 }), []);
  const categories = categoriesState.data?.categories || [];
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState({ search: '', categoryId: '' });
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const [creating, setCreating] = useState(false);
  const state = useAsync(() => listProducts({ ...query, page, limit: 20 }), [query.search, query.categoryId, page]);
  const categoryName = (id) => categories.find((c) => c.id === id)?.name || '—';

  return (
    <>
      <div className="admin-card">
        <h2>Not available in the current backend</h2>
        <ul className="admin-muted" style={{ margin: 0, paddingLeft: 18 }}>
          {MISSING_CONTRACTS.map((m) => <li key={m}>{m}</li>)}
        </ul>
      </div>

      <div className="admin-card">
        <div className="admin-actions" style={{ justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0 }}>New product</h2>
          <button type="button" className="admin-btn is-outline" onClick={() => setCreating((c) => !c)}>{creating ? 'Close' : 'Create product'}</button>
        </div>
        {creating && (
          <div style={{ marginTop: 12 }}>
            <p className="admin-msg is-error">
              New products start active with a default variant and a stock of 0. There is no stock or image endpoint yet,
              so a new product cannot be bought until its inventory is set outside this portal.
            </p>
            <ProductForm categories={categories} submitLabel="Create product" onSaved={() => state.reload()} />
          </div>
        )}
      </div>

      <div className="admin-card">
        <h2>Products</h2>
        <p className="admin-muted">Lists active, purchasable products only (public catalogue).</p>
        <form
          className="admin-filters"
          onSubmit={(e) => {
            e.preventDefault();
            setQuery((q) => ({ ...q, search: search.trim() }));
            setPage(1);
          }}
        >
          <label>Search<input value={search} onChange={(e) => setSearch(e.target.value)} /></label>
          <label>Category
            <select value={query.categoryId} onChange={(e) => { setQuery((q) => ({ ...q, categoryId: e.target.value })); setPage(1); }}>
              <option value="">All</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <button type="submit" className="admin-btn">Search</button>
        </form>
        <Loading state={state}>
          {(d) =>
            d.products.length === 0 ? (
              <p className="admin-muted">No products found.</p>
            ) : (
              <>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Flags</th><th /></tr></thead>
                    <tbody>
                      {d.products.map((p) => (
                        <React.Fragment key={p.id}>
                          <tr>
                            <td>{p.name}<br /><span className="admin-muted">{p.slug}</span></td>
                            <td>{categoryName(p.categoryId)}</td>
                            <td>{formatMoney(p.price)}</td>
                            <td>{[p.isFeatured && 'Featured', p.isPersonalizable && 'Baby name'].filter(Boolean).join(' · ') || '—'}</td>
                            <td><button type="button" className="admin-btn is-outline" onClick={() => setOpen(open === p.id ? null : p.id)}>{open === p.id ? 'Close' : 'Edit'}</button></td>
                          </tr>
                          {open === p.id && (
                            <tr><td colSpan={5}><ProductEditor listed={p} categories={categories} onSaved={state.reload} /></td></tr>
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
    </>
  );
};

export default AdminProducts;
