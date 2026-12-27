export const heroSlides = [
  {
    image: '/assets/images/hero/hero_mother_baby.webp',
    title: 'Made Just For Their Little World',
    subtitle: 'Every baby deserves something special. Arhaviora creates premium, personalized products.',
    ctaText: 'Start Personalizing',
    ctaLink: '/#personalizer-section'
  },
  {
    image: '/assets/images/collections/baby_essentials.webp',
    title: 'Crafted with Love, Designed to Last',
    subtitle: 'Explore our collection of hand-crafted premium products made with organic baby-safe cotton.',
    ctaText: 'Shop Gift Sets',
    ctaLink: '/shop?category=baby-shower-gifts'
  },
  {
    image: '/assets/images/collections/baby_clothing.webp',
    title: 'Cozy Essentials for Every Milestone',
    subtitle: 'Wrap your little ones in the softest blankets and custom clothing personalized just for them.',
    ctaText: 'Explore Clothing',
    ctaLink: '/shop?search=clothing'
  }
];

// Only product groups the live catalogue can show: real category slugs, or a
// search where the group exists without its own category.
export const collections = [
  { id: 'c2', title: 'Baby\nClothing', link: '/shop?search=clothing', image: '/assets/images/collections/baby_clothing.webp', featured: true },
  { id: 'c3', title: 'New Born\nEssentials', link: '/shop?category=new-born-essentials', image: '/assets/images/collections/newborn_essentials.webp' },
  { id: 'c5', title: 'Baby Shower\nGifts', link: '/shop?category=baby-shower-gifts', image: '/assets/images/collections/baby_shower_gifts.webp' },
];

export const promiseItems = [
  { title: 'Made Just For Their Little World', desc: 'Every piece is uniquely personalized for your baby.' },
  { title: 'Premium Baby–Safe Materials', desc: 'Gentle, soft, and safe for delicate newborn skin.' },
  { title: 'Beautiful Gift Experience', desc: 'Elegantly packed in signature boxes, ready to gift.' },
  { title: 'Crafted to Last', desc: 'Made with exceptional care and attention to every detail.' },
];

export const faqItems = [
  { q: 'Can I personalize every product?', a: "Products marked 'Personalized' accept your text on the product page. The final price is confirmed in your cart." },
];
