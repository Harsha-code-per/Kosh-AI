export const MAX_NOTICE_LENGTH = 20_000;

export function normalizeDigits(text: string) {
  return text.replace(/[०-९೦-೯]/g, digit => String(digit.charCodeAt(0) - (digit >= "೦" ? 0x0ce6 : 0x0966)));
}

export function noticeInput(text: string) {
  return normalizeDigits(text.slice(0, MAX_NOTICE_LENGTH)).replace(/[‐‑‒–—−]/g, "-");
}
