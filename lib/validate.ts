// Input sanitization + validation helpers (server-side).

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Strip control characters (C0 + DEL), trim whitespace and cap the length of a
 * user-supplied string. React escapes output, so this is defense-in-depth
 * against control-character/over-long-input abuse rather than XSS.
 */
export function sanitizeText(value: string, maxLength: number): string {
  return value
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLength);
}

/** Basic but practical email shape check. */
export function isValidEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim());
}

export function isValidNationalId(value: string): boolean {
  return /^[VEve]-?[0-9]{6,9}$/.test(value.trim());
}

export function isValidVenezuelanPhone(value: string): boolean {
  const normalized = value.replace(/[().-]/g, "").replace(/\s/g, "").trim();
  return /^((\+58|0058)?0?(412|414|416|424|426)[0-9]{7})$/.test(normalized);
}

export function isValidPaymentReference(method: string, value: string): boolean {
  const reference = value.trim();
  if (reference.length < 6 || reference.length > 100) return false;

  if (method === "pagomovil" || method === "transferencia") {
    return /^\d{6,20}$/.test(reference);
  }
  if (method === "binance") {
    return /^[A-Z0-9-]{6,20}$/i.test(reference);
  }
  if (method === "zelle") {
    return /^[A-Z0-9@._+-]{6,100}$/i.test(reference);
  }
  return false;
}
