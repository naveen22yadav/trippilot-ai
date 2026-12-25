export function formatINR(value) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(num));
}

export function formatDateShort(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function calcDaysInclusive(startDate, endDate) {
  if (!startDate || !endDate) return 0;
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  if (end < start) return -1;
  return Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
}

export function addDaysISO(dateStr, days) {
  const d = dateStr ? new Date(`${dateStr}T00:00:00Z`) : new Date();
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function renderInlineMarkdown(text = '') {
  // Safe simple bold/italic parser without dangerouslySetInnerHTML
  const parts = String(text).split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return { key: idx, type: 'strong', value: part.slice(2, -2) };
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return { key: idx, type: 'em', value: part.slice(1, -1) };
    }
    return { key: idx, type: 'text', value: part };
  });
}

export const INTEREST_OPTIONS = [
  'Adventure',
  'History',
  'Nature',
  'Food',
  'Shopping',
  'Beaches',
  'Spirituality',
];

export const TRAVEL_STYLES = ['Budget', 'Moderate', 'Luxury'];
export const TRANSPORT_OPTIONS = ['Train', 'Bus', 'Flight', 'Car', 'Flexible'];
export const ACCOMMODATION_OPTIONS = [
  'Heritage Haveli / Boutique Hotel',
  'Budget Hostel / Homestay',
  'Business / 3-Star Hotel',
  'Luxury Resort & Spa',
  'Beach Villa / Eco Lodge',
];

export const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1200&q=80';
