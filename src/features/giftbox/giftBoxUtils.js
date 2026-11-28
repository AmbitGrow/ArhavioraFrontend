import { useEffect, useState } from 'react';
import { getGiftBoxTemplate } from '../../services/api/giftBoxes';

// Live template details, cached per page load, used only to label CART and
// CHECKOUT gift boxes (the cart returns ids and prices, not names). Order history
// never uses this: orders render their own immutable snapshots.
const templateCache = new Map();

export const fetchGiftBoxTemplate = (templateId) => {
  if (!templateCache.has(templateId)) {
    templateCache.set(
      templateId,
      getGiftBoxTemplate(templateId)
        .then((data) => data.template)
        .catch((error) => {
          templateCache.delete(templateId);
          throw error;
        })
    );
  }
  return templateCache.get(templateId);
};

// -> { [templateId]: template } for the templates that loaded.
export const useGiftBoxTemplates = (templateIds = []) => {
  const key = [...new Set(templateIds)].sort().join(',');
  const [templates, setTemplates] = useState({});

  useEffect(() => {
    if (!key) return undefined;
    let alive = true;
    const ids = key.split(',');
    Promise.allSettled(ids.map(fetchGiftBoxTemplate)).then((results) => {
      if (!alive) return;
      const next = {};
      results.forEach((r, i) => {
        if (r.status === 'fulfilled') next[ids[i]] = r.value;
      });
      setTemplates(next);
    });
    return () => {
      alive = false;
    };
  }, [key]);

  return templates;
};

export const variantText = (attributes) => Object.values(attributes || {}).filter(Boolean).join(' / ');

// Labels for one cart/checkout gift box item from the live template. Missing
// pieces stay null rather than being guessed.
export const describeGiftBoxItem = (template, item) => {
  for (const group of template?.groups || []) {
    const choice = group.choices.find((c) => c.id === item.giftBoxChoiceId);
    if (choice) {
      const variant = choice.variants.find((v) => v.id === item.productVariantId);
      return {
        groupLabel: group.label,
        title: choice.label || choice.product.name,
        variantLabel: variant ? variantText(variant.attributes) : null,
        available: Boolean(choice.isAvailable && variant),
      };
    }
  }
  return { groupLabel: null, title: null, variantLabel: null, available: null };
};

// Same normalization and length rule the backend applies to baby names.
export const normalizeBabyName = (text = '') => text.normalize('NFC').trim();
export const babyNameLength = (text = '') => [...normalizeBabyName(text)].length;
export const acceptsBabyName = (product) =>
  Boolean(product?.isPersonalizable && product.personalizationMaxCharacters != null);
