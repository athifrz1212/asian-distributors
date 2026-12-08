import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency: string = 'Rs.'): string {
  return `${currency} ${Number(amount || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return '-';
  const d = new Date(date);
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return '-';
  const d = new Date(date);
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Validate IMEI using standard 15-digit Luhn algorithm check.
 */
export function validateIMEI(imei: string): { valid: boolean; reason?: string } {
  const cleaned = imei.trim().replace(/[\s-]/g, '');

  if (!/^\d{15}$/.test(cleaned)) {
    return {
      valid: false,
      reason: `IMEI must be exactly 15 numeric digits (got ${cleaned.length} digits).`,
    };
  }

  let sum = 0;
  for (let i = 0; i < 15; i++) {
    let digit = parseInt(cleaned[i], 10);
    // Double every second digit starting from index 1 (second digit)
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) {
        digit = Math.floor(digit / 10) + (digit % 10);
      }
    }
    sum += digit;
  }

  if (sum % 10 !== 0) {
    return {
      valid: false,
      reason: 'IMEI checksum validation failed (Luhn check).',
    };
  }

  return { valid: true };
}

/**
 * Clean and parse bulk IMEI strings (newline, comma, or space separated)
 */
export function parseBulkIMEIs(text: string): string[] {
  return text
    .split(/[\r\n,;]+/)
    .map((s) => s.trim().replace(/[\s-]/g, ''))
    .filter((s) => s.length > 0);
}
