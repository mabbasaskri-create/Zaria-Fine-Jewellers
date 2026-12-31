export const BRAND = {
  name: 'Zaria',
  legalName: 'Zaria Fine Jewellery',
  tagline: 'Fine Jewellery',
  monogram: 'Z',
  email: 'care@zaria.pk',
  phone: '+92 21 3583 0420',
  whatsapp: '+92 300 042 2026',
  address: 'Studio 04, Khayaban-e-Shahbaz, DHA Phase VI, Karachi 75500, Pakistan',
  hours: 'Monday – Saturday, 11:00 AM – 8:00 PM PKT',
  instagram: 'https://www.instagram.com/',
  facebook: 'https://www.facebook.com/',
  pinterest: 'https://www.pinterest.com/',
  currency: 'PKR',
};

export const FREE_SHIPPING_THRESHOLD = 15_000;
export const STANDARD_SHIPPING_FEE = 350;
export const DELIVERY_ESTIMATE = '3–5 working days';

export const DEMO_CREDENTIALS = {
  admin: { email: 'admin@zaria.pk', password: 'Zaria@2026' },
  customer: { email: 'ayesha@example.com', password: 'Zaria@2026' },
};

export const ORDER_STATUS_META: Record<
  string,
  { label: string; tone: 'gold' | 'blue' | 'amber' | 'violet' | 'green' | 'red'; description: string }
> = {
  pending: {
    label: 'Pending confirmation',
    tone: 'amber',
    description: 'We have received your order and will confirm it shortly.',
  },
  confirmed: {
    label: 'Confirmed',
    tone: 'gold',
    description: 'Your order has been confirmed by our client care team.',
  },
  processing: {
    label: 'In atelier',
    tone: 'violet',
    description: 'Your pieces are being inspected, polished and packed.',
  },
  shipped: {
    label: 'Shipped',
    tone: 'blue',
    description: 'Your parcel is on its way with our insured courier.',
  },
  delivered: {
    label: 'Delivered',
    tone: 'green',
    description: 'Your order has been delivered. We hope it brings you joy.',
  },
  cancelled: {
    label: 'Cancelled',
    tone: 'red',
    description: 'This order was cancelled. Please contact us if you need help.',
  },
};

export const TRACKING_STAGES = [
  { key: 'pending', label: 'Order placed', description: 'Order received and awaiting confirmation.' },
  { key: 'confirmed', label: 'Confirmed', description: 'Verified by our client care team.' },
  { key: 'processing', label: 'In atelier', description: 'Quality checked, polished and packed.' },
  { key: 'shipped', label: 'Shipped', description: 'Handed to our insured courier.' },
  { key: 'delivered', label: 'Delivered', description: 'Signed for at your doorstep.' },
] as const;

export const PROVINCES = [
  'Punjab',
  'Sindh',
  'Khyber Pakhtunkhwa',
  'Balochistan',
  'Islamabad Capital Territory',
  'Gilgit-Baltistan',
  'Azad Jammu & Kashmir',
];
