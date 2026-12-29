import React, { useRef, useState } from 'react';
import {
  attachProductImage,
  removeProductImage,
  reorderProductImages,
  setPrimaryProductImage,
  uploadMedia,
} from '../../services/api/admin';
import { variantText } from '../giftbox/giftBoxUtils';
import { Message, errorText } from '../../pages/Admin/adminShared';

// PROD-016 product images. The backend owns the primary-image rules; this panel
// only sends the request and reloads the product.

const inDisplayOrder = (images) => [...images].sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));

export const ProductImages = ({ product, onChanged }) => {
  const [file, setFile] = useState(null);
  const [altText, setAltText] = useState('');
  const [variantId, setVariantId] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const inFlight = useRef(false);
  const input = useRef(null);
  const images = inDisplayOrder(product.images || []);
  const variantName = (id) => {
    const variant = product.variants.find((v) => v.id === id);
    return variant ? variantText(variant.attributes) || variant.sku : 'Variant';
  };

  const run = async (request, okText) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setMessage(null);
    try {
      await request();
      setMessage({ ok: true, text: okText });
    } catch (err) {
      setMessage({ ok: false, text: errorText(err) });
    } finally {
      inFlight.current = false;
      setBusy(false);
      onChanged(); // a failed or lost request may still have changed the gallery
    }
  };

  const move = (index, step) => {
    const ids = images.map((i) => i.id);
    [ids[index], ids[index + step]] = [ids[index + step], ids[index]];
    run(() => reorderProductImages(product.id, ids), 'Image order saved.');
  };

  const upload = (e) => {
    e.preventDefault();
    if (!file) return;
    run(async () => {
      const { media } = await uploadMedia(file);
      await attachProductImage(product.id, {
        url: media.url,
        ...(altText.trim() ? { altText: altText.trim() } : {}),
        ...(variantId ? { productVariantId: variantId } : {}),
      });
      setFile(null);
      setAltText('');
      if (input.current) input.current.value = '';
    }, 'Image added.');
  };

  return (
    <div>
      <h3 style={{ fontSize: 14, margin: '20px 0 8px' }}>Images</h3>
      {images.length === 0 && <p className="admin-muted">No images yet.</p>}
      {images.length > 0 && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Image</th><th>Details</th><th /></tr></thead>
            <tbody>
              {images.map((image, index) => (
                <tr key={image.id}>
                  <td><img src={image.url} alt={image.altText || ''} width={64} height={64} style={{ objectFit: 'cover' }} /></td>
                  <td>
                    {image.altText || <span className="admin-muted">No description</span>}
                    <br />
                    <span className="admin-muted">
                      {[image.isPrimary && 'Primary', image.productVariantId && variantName(image.productVariantId)]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </td>
                  <td>
                    <div className="admin-actions">
                      <button type="button" className="admin-btn is-outline" disabled={busy || index === 0} onClick={() => move(index, -1)} aria-label={`Move image ${index + 1} up`}>Up</button>
                      <button type="button" className="admin-btn is-outline" disabled={busy || index === images.length - 1} onClick={() => move(index, 1)} aria-label={`Move image ${index + 1} down`}>Down</button>
                      {!image.isPrimary && !image.productVariantId && (
                        <button type="button" className="admin-btn is-outline" disabled={busy} onClick={() => run(() => setPrimaryProductImage(product.id, image.id), 'Primary image set.')}>Make primary</button>
                      )}
                      <button
                        type="button"
                        className="admin-btn is-outline"
                        disabled={busy}
                        onClick={() => window.confirm('Remove this image from the product?') && run(() => removeProductImage(image.id), 'Image removed.')}
                      >
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <form className="admin-form" onSubmit={upload} style={{ marginTop: 12 }}>
        <label>Image file<input ref={input} type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0] || null)} /></label>
        <label>Description for screen readers (optional)<input value={altText} maxLength={150} onChange={(e) => setAltText(e.target.value)} /></label>
        <label>Applies to
          <select value={variantId} onChange={(e) => setVariantId(e.target.value)}>
            <option value="">Whole product</option>
            {product.variants.map((v) => <option key={v.id} value={v.id}>{variantText(v.attributes) || v.sku}</option>)}
          </select>
        </label>
        <div className="admin-span">
          <Message value={message} />
          <button type="submit" className="admin-btn" disabled={busy || !file}>{busy ? 'Saving…' : 'Upload image'}</button>
        </div>
      </form>
    </div>
  );
};

export default ProductImages;
