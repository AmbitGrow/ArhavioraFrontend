import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { StarIcon, HeartIcon, GiftIcon, TruckIcon, ShieldCheckIcon } from '../Icons/Icons';
import './Personalizer.css';

// MVP personalization is the baby's name only (no font or thread-colour
// choice), entered on each personalizable product page. This section is an
// illustrative name preview, rendered in the previous default style.
const PREVIEW_STYLE = { fontFamily: "'Playfair Display', serif", color: '#E28891' };

export const Personalizer = ({
  showGiftMessage = false,
  showSectionHeading = true,
  className = ''
}) => {
  const [customName, setCustomName] = useState('Vivaan');
  const [giftMessage, setGiftMessage] = useState('');

  return (
    <section className={`personalizer-section ${showGiftMessage ? 'has-gift-msg' : ''} ${className}`} id="personalizer-section">
      {showSectionHeading && (
        <div className="pers-heading-group">
          <div className="pers-section-pre">Personalized With Love</div>
          <h2 className="pers-section-h2">Create something Truly Yours</h2>
        </div>
      )}

      <div className="pers-layout">
        <div className="pers-form-card">
          <div className="pers-form-head">
            <div className="pers-head-icon">
              <GiftIcon size={20} color="#D44D60" />
            </div>
            <div className="pers-head-text-group">
              <span className="pers-form-title">Preview Your Baby's Name</span>
              <p className="pers-form-sub">Type a name to see an illustrative preview</p>
            </div>
          </div>

          <div className="pers-form-group">
            <label className="pers-label">Baby's Name</label>
            <div className="pers-input-wrap">
              <StarIcon size={18} color="#8E8E93" fill="none" />
              <input
                className="pers-input"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Vivaan"
                maxLength={14}
              />
            </div>
          </div>

          {showGiftMessage && (
            <div className="pers-form-group">
              <label className="pers-label">Gift Message ( Optional )</label>
              <textarea
                value={giftMessage}
                onChange={(e) => setGiftMessage(e.target.value)}
                placeholder="Happy birthday Sophia"
                className="pers-textarea-input"
                rows="3"
              />
            </div>
          )}

          <div className="pers-preview-hint-btn" role="note">
            <span className="pers-hint-icon-circle">
              <HeartIcon size={14} color="#2D2A26" />
            </span>
            <span>Add your baby's name on any personalized product page</span>
          </div>
        </div>

        <div className="pers-preview-card">
          <div className="pers-live-badge">
            <span className="pers-live-icon-circle">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#D44D60" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </span>
            <span className="pers-live-text">Live Preview</span>
          </div>

          <div className="pers-canvas-wrap">
            <img
              src="/assets/images/personalizer/blanket_canvas.png"
              alt="Personalized Blanket Preview"
              className="pers-canvas-img"
            />
            <div
              className="pers-text-overlay"
              style={PREVIEW_STYLE}
            >
              {customName || 'Vivaan'}
            </div>
          </div>

          <p className="pers-form-sub" style={{ textAlign: 'center', marginTop: 12 }}>
            Illustrative preview only. Personalization text is entered on each product page.
          </p>

          <div className="pers-quality-bar">
            <span>Premium Quality</span>
            <span className="pers-dot-gold">•</span>
            <span>Handmade</span>
            <span className="pers-dot-gold">•</span>
            <span>Made with Love</span>
          </div>
        </div>
      </div>

      {showSectionHeading && (
        <>
          <div className="pers-benefits">
            <div className="pers-benefit">
              <div className="pers-ben-icon"><GiftIcon size={20} color="#D44D60" /></div>
              <div><div className="pers-ben-title">Gift Ready</div><div className="pers-ben-sub">Beautifully Packed,</div></div>
            </div>
            <div className="pers-benefit-divider"></div>
            <div className="pers-benefit">
              <div className="pers-ben-icon"><TruckIcon size={20} color="#D44D60" /></div>
              <div><div className="pers-ben-title">Free Shipping on All Orders</div><div className="pers-ben-sub">Standard delivery 5–7 business days · Personalized 7–10 business days</div></div>
            </div>
            <div className="pers-benefit-divider"></div>
            <div className="pers-benefit">
              <div className="pers-ben-icon"><HeartIcon size={20} color="#D44D60" /></div>
              <div><div className="pers-ben-title">Made with love</div><div className="pers-ben-sub">Happy Parents</div></div>
            </div>
            <div className="pers-benefit-divider"></div>
            <div className="pers-benefit">
              <div className="pers-ben-icon"><ShieldCheckIcon size={20} color="#D44D60" /></div>
              <div><div className="pers-ben-title">Baby Safe</div><div className="pers-ben-sub">Non Toxic & Babysafe</div></div>
            </div>
          </div>

          <div className="pers-cta">
            <Link to="/shop?category=personalized" className="pers-btn-rose">
              All Personalized Products <span className="pers-btn-icon-circle"><img src="/assets/icons/right_arrow.png" alt="Arrow" width="28" height="28" style={{ display: 'block' }} /></span>
            </Link>
          </div>
        </>
      )}
    </section>
  );
};
