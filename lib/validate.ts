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
