const numberFormat = (digits: number) =>
  new Intl.NumberFormat('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });

export function formatNumber(value: number, digits = 0): string {
  return numberFormat(digits).format(value);
}

export function formatKg(kg: number): string {
  return `${formatNumber(kg, Number.isInteger(kg) ? 0 : 1)} kg`;
}

export function formatTonnes(kg: number): string {
  return `${formatNumber(kg / 1000, 1)} t`;
}

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const shortDateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });

export function formatDate(date: Date): string {
  return dateFormat.format(date);
}

// expects a YYYY-MM-DD key
export function formatShortDate(key: string): string {
  const [year, month, day] = key.split('-').map(Number);
  return shortDateFormat.format(new Date(year!, month! - 1, day!));
}
