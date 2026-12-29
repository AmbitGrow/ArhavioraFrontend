import React, { useRef, useState } from 'react';
import { useAsync } from '../../hooks/useAsync';
import { listCategories } from '../../services/api/catalogue';
import {
  adjustStock,
  createProduct,
  createVariant,
  deactivateProduct,
  deactivateVariant,
  getAdminProduct,
  listAdminProducts,
  reactivateProduct,
  reactivateVariant,
  restockVariant,
  updateProduct,
  updateVariant,
} from '../../services/api/admin';
import { formatMoney } from '../../utils/currency';
import { ProductImages } from '../../features/admin/ProductImages';
import { Loading, Message, Pager, errorText } from './adminShared';

// Product Management over the existing PROD and INV contracts: list and read every
// product (including inactive), create/update products (prices, compare-at,
// featured, baby-name personalization configuration, SEO meta),
// activate/deactivate products, create/update/deactivate/reactivate variants and restock or correct stock.

const MISSING_CONTRACTS = [
  'category activate / deactivate',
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

const StockControl = ({ variant, onChanged }) => {
  const [quantity, setQuantity] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const inFlight = useRef(false);
  const amount = /^-?\d+$/.test(quantity.trim()) ? Number(quantity) : null;

  const run = async (request) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setMessage(null);
    try {
      const res = await request();
      setMessage({ ok: true, text: `Stock is now ${res.stockQuantity}.` });
      setQuantity('');
      setNote('');
      onChanged();
    } catch (err) {
      // The request may still have been applied (for example a lost response): reload before retrying.
      setMessage({ ok: false, text: errorText(err) });
      onChanged();
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  if (variant.stockQuantity === null) return <span className="admin-muted">No inventory record</span>;

  return (
    <div>
      <span>In stock: <strong>{variant.stockQuantity}</strong></span>
      <input inputMode="numeric" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="Quantity" aria-label={`Stock quantity for ${variant.sku}`} />
      <input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional)" aria-label={`Stock note for ${variant.sku}`} />
      <div className="admin-actions">
        <button type="button" className="admin-btn is-outline" disabled={busy || !(amount > 0)} onClick={() => run(() => restockVariant(variant.id, { quantity: amount, note: note.trim() }))}>Restock (add)</button>
        <button type="button" className="admin-btn is-outline" disabled={busy || !amount} onClick={() => run(() => adjustStock(variant.id, { changeQuantity: amount, note: note.trim() }))}>Adjust (+/−)</button>
      </div>
      <Message value={message} />
    </div>
  );
};

const VariantRow = ({ variant, onChanged, onStockChanged }) => {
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
      <td>
        <input value={form.sku} onChange={set('sku')} aria-label="Variant SKU" />
        <br /><span className="admin-muted">{[variant.isActive ? 'Active' : 'Inactive', variant.isDefault && 'default'].filter(Boolean).join(' · ')}</span>
      </td>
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
      <td><StockControl variant={variant} onChanged={onStockChanged} /></td>
      <td>
        <div className="admin-actions">
          <button type="button" className="admin-btn" disabled={busy} onClick={save}>Save</button>
          {variant.isActive ? (
            <button type="button" className="admin-btn is-outline" disabled={busy} onClick={() => run(() => deactivateVariant(variant.id), 'Variant deactivated.', () => onChanged(`Variant ${variant.sku} deactivated.`))}>Deactivate</button>
          ) : (
            <button type="button" className="admin-btn is-outline" disabled={busy} onClick={() => run(() => reactivateVariant(variant.id), 'Variant reactivated.', () => onChanged(`Variant ${variant.sku} reactivated.`))}>Reactivate</button>
          )}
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

const ProductStatus = ({ product, onChanged }) => {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const inFlight = useRef(false);

  const toggle = async () => {
    const question = product.isActive
      ? `Deactivate "${product.name}"? It will be hidden from the store and cannot be bought.`
      : `Reactivate "${product.name}"? It will be visible in the store again.`;
    if (inFlight.current || !window.confirm(question)) return;
    inFlight.current = true;
    setBusy(true);
    setMessage(null);
    try {
      await (product.isActive ? deactivateProduct : reactivateProduct)(product.id);
      setMessage({ ok: true, text: product.isActive ? 'Product deactivated.' : 'Product reactivated.' });
      onChanged();
    } catch (err) {
      setMessage({ ok: false, text: errorText(err) });
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  return (
    <div style={{ marginBottom: 12 }}>
      {!product.isActive && <p className="admin-msg is-error">This product is inactive and hidden from the store.</p>}
      <button type="button" className="admin-btn is-outline" disabled={busy} onClick={toggle}>
        {product.isActive ? 'Deactivate product' : 'Reactivate product'}
      </button>
      <Message value={message} />
    </div>
  );
};

const ProductEditor = ({ listed, categories, onSaved }) => {
  const state = useAsync(() => getAdminProduct(listed.id), [listed.id]);
  const [message, setMessage] = useState(null);
  // Held here: saving reloads the product, which remounts the form.
  const [saveMessage, setSaveMessage] = useState(null);
  const reload = () => {
    state.reload();
    onSaved(); // the list shows price, category and flags too
  };

  return (
    <Loading state={state} label="Loading product…">
      {({ product }) => {
        // The public category list omits inactive categories; keep this product's own one selectable.
        const options = categories.some((c) => c.id === product.categoryId) || !product.category
          ? categories
          : [...categories, { id: product.categoryId, name: product.category.name }];
        const initial = {
          ...emptyProduct,
          id: product.id,
          sku: product.sku,
          name: product.name,
          description: product.description || '',
          categoryId: product.categoryId,
          price: product.price,
          compareAtPrice: product.compareAtPrice ?? '',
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
            <ProductStatus product={product} onChanged={reload} />
            <Message value={saveMessage} />
            <ProductForm
              key={JSON.stringify(initial)} // reset only when the backend values change
              initial={initial}
              categories={options}
              submitLabel="Save product"
              onSaved={() => {
                setSaveMessage({ ok: true, text: `Product saved.` });
                reload();
              }}
            />
            <ProductImages product={product} onChanged={reload} />
            <h3 style={{ fontSize: 14, margin: '20px 0 8px' }}>Variants and stock</h3>
            <Message value={message} />
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>SKU</th><th>Attributes</th><th>Price</th><th>Compare-at</th><th>Stock</th><th /></tr></thead>
                <tbody>
                  {product.variants.map((v) => (
                    <VariantRow
                      key={`${v.id}:${v.effectiveSellingPrice}:${v.sku}:${v.isActive}`}
                      variant={v}
                      onChanged={(text) => {
                        setMessage({ ok: true, text });
                        reload();
                      }}
                      onStockChanged={state.reload}
                    />
                  ))}
                </tbody>
              </table>
            </div>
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
  const [query, setQuery] = useState({ search: '', categoryId: '', isActive: '' });
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const [creating, setCreating] = useState(false);
  const state = useAsync(() => listAdminProducts({ ...query, page, limit: 20 }), [query.search, query.categoryId, query.isActive, page]);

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
            <p className="admin-muted">
              New products start active with a default variant and a stock of 0. After creating one, open it in the list
              below to add stock and images.
            </p>
            <ProductForm categories={categories} submitLabel="Create product" onSaved={() => state.reload()} />
          </div>
        )}
      </div>

      <div className="admin-card">
        <h2>Products</h2>
        <p className="admin-muted">All products, including inactive and out-of-stock ones.</p>
        <form
          className="admin-filters"
          onSubmit={(e) => {
            e.preventDefault();
            setQuery((q) => ({ ...q, search: search.trim() }));
            setPage(1);
          }}
        >
          <label>Search name or SKU<input value={search} onChange={(e) => setSearch(e.target.value)} /></label>
          <label>Category
            <select value={query.categoryId} onChange={(e) => { setQuery((q) => ({ ...q, categoryId: e.target.value })); setPage(1); }}>
              <option value="">All</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label>Status
            <select value={query.isActive} onChange={(e) => { setQuery((q) => ({ ...q, isActive: e.target.value })); setPage(1); }}>
              <option value="">All</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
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
                            <td>{p.category?.name || '—'}</td>
                            <td>{formatMoney(p.price)}</td>
                            <td>{[!p.isActive && 'Inactive', p.isFeatured && 'Featured', p.isPersonalizable && 'Baby name'].filter(Boolean).join(' · ') || '—'}</td>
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
