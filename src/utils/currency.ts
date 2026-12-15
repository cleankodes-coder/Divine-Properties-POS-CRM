export function formatPKR(amount: number, compact = true): string {
  if (!Number.isFinite(amount)) return 'PKR 0';
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';

  if (!compact || abs < 100_000) {
    return `${sign}PKR ${Math.round(abs).toLocaleString('en-PK')}`;
  }

  if (abs >= 10_000_000) {
    const crore = abs / 10_000_000;
    const formatted = Number.isInteger(crore)
      ? crore.toString()
      : parseFloat(crore.toFixed(2)).toString();
    return `${sign}PKR ${formatted} Crore`;
  }

  const lakh = abs / 100_000;
  const formatted = Number.isInteger(lakh)
    ? lakh.toString()
    : parseFloat(lakh.toFixed(2)).toString();
  return `${sign}PKR ${formatted} Lakh`;
}

export function formatExactPKR(amount: number): string {
  if (!Number.isFinite(amount)) return 'PKR 0';
  const sign = amount < 0 ? '-' : '';
  return `${sign}PKR ${Math.round(Math.abs(amount)).toLocaleString('en-PK')}`;
}

export function formatPKRWithMode(
  amount: number,
  options?: { compact?: boolean; privacyMode?: boolean }
): string {
  if (options?.privacyMode) return 'PKR ••••••';
  const compact = options?.compact ?? true;
  return compact ? formatPKR(amount, true) : formatExactPKR(amount);
}

/**
 * Parses natural PKR inputs such as:
 * "500000", "5,00,000", "5 lakh", "5 lac", "1.5 crore", "1.5 cr", "25k", "25 thousand"
 */
export function parsePKRInput(input: string | number): { value: number; valid: boolean } {
  if (typeof input === 'number') {
    return Number.isFinite(input) && input >= 0
      ? { value: Math.round(input), valid: true }
      : { value: 0, valid: false };
  }
  const raw = input.trim().toLowerCase();
  if (!raw) return { value: 0, valid: false };

  const cleaned = raw
    .replace(/pkr|rs\.?|rupees?/gi, '')
    .replace(/,/g, '')
    .trim();

  const match = cleaned.match(/^(-?\d+(?:\.\d+)?)\s*(crore|crores|cr|lakh|lakhs|lac|lacs|k|thousand|m|million)?$/i);
  if (!match) return { value: 0, valid: false };

  const num = parseFloat(match[1]);
  if (!Number.isFinite(num) || num < 0) return { value: 0, valid: false };

  const unit = (match[2] || '').toLowerCase();
  let multiplier = 1;
  if (unit === 'crore' || unit === 'crores' || unit === 'cr') multiplier = 10_000_000;
  else if (unit === 'lakh' || unit === 'lakhs' || unit === 'lac' || unit === 'lacs') multiplier = 100_000;
  else if (unit === 'm' || unit === 'million') multiplier = 1_000_000;
  else if (unit === 'k' || unit === 'thousand') multiplier = 1_000;

  return { value: Math.round(num * multiplier), valid: true };
}

export function getKarachiNow(): Date {
  const now = new Date();
  const str = now.toLocaleString('en-US', { timeZone: 'Asia/Karachi' });
  return new Date(str);
}

export function getKarachiGreeting(): string {
  const karachi = getKarachiNow();
  const hour = karachi.getHours();
  if (hour >= 5 && hour < 12) return 'Good Morning';
  if (hour >= 12 && hour < 17) return 'Good Afternoon';
  if (hour >= 17 && hour < 21) return 'Good Evening';
  return 'Good Evening';
}

export function formatKarachiDateTime(dateInput?: string | Date): string {
  const d = dateInput ? new Date(dateInput) : new Date();
  return d.toLocaleString('en-PK', {
    timeZone: 'Asia/Karachi',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatKarachiDate(dateInput?: string | Date): string {
  const d = dateInput ? new Date(dateInput) : new Date();
  return d.toLocaleDateString('en-PK', {
    timeZone: 'Asia/Karachi',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getISODateOffset(daysOffset: number): string {
  const d = getKarachiNow();
  d.setDate(d.getDate() + daysOffset);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getISOTimestampOffset(daysOffset: number, hoursOffset = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  d.setHours(d.getHours() + hoursOffset);
  return d.toISOString();
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  const num = Math.floor(100 + Math.random() * 900);
  return `${prefix}-${num}${rand}`;
}

export function exportToCSV(filename: string, headers: string[], rows: (string | number | boolean | undefined)[][]): void {
  const escape = (val: string | number | boolean | undefined) => {
    const s = val === undefined || val === null ? '' : String(val);
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
