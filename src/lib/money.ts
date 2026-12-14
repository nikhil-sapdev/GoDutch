export const CURRENCIES = [
  { code: 'EUR', label: 'Euro (EUR)' },
  { code: 'USD', label: 'US dollar (USD)' },
  { code: 'GBP', label: 'Pound sterling (GBP)' },
  { code: 'INR', label: 'Indian rupee (INR)' },
  { code: 'AUD', label: 'Australian dollar (AUD)' },
  { code: 'CAD', label: 'Canadian dollar (CAD)' },
  { code: 'CHF', label: 'Swiss franc (CHF)' },
  { code: 'SEK', label: 'Swedish krona (SEK)' },
  { code: 'SGD', label: 'Singapore dollar (SGD)' },
  { code: 'AED', label: 'UAE dirham (AED)' },
  { code: 'BRL', label: 'Brazilian real (BRL)' },
  { code: 'MXN', label: 'Mexican peso (MXN)' },
  { code: 'ZAR', label: 'South African rand (ZAR)' },
];

const symbols: Record<string, string> = {
  EUR: '€',
  USD: '$',
  GBP: '£',
  INR: '₹',
  AUD: 'A$',
  CAD: 'C$',
  CHF: 'CHF ',
  SEK: 'kr ',
  SGD: 'S$',
  AED: 'AED ',
  BRL: 'R$',
  MXN: 'MX$',
  ZAR: 'R ',
};

/** Amounts are stored in minor units (cents) to keep the math exact. */
export function formatMoney(cents: number, currency: string): string {
  const amount = cents / 100;
  const fixed = amount.toFixed(2);
  const symbol = symbols[currency] ?? `${currency} `;
  const [whole, fraction] = fixed.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const sign = grouped.startsWith('-') ? '-' : '';
  const digits = sign ? grouped.slice(1) : grouped;
  return `${sign}${symbol}${digits}.${fraction}`;
}

export function parseAmountToCents(input: string): number | null {
  const value = input.trim().replace(',', '.');
  if (!/^\d+(\.\d{0,2})?$/.test(value)) return null;
  const [whole, fraction = ''] = value.split('.');
  const cents = Number(whole) * 100 + Number((fraction + '00').slice(0, 2));
  if (!Number.isFinite(cents) || cents <= 0) return null;
  return cents;
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function todayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}
