export function normalizeWhatsapp(value) {
  const raw = value.trim();
  if (!/^\+?[\d\s().-]+$/.test(raw) || (raw.match(/\+/g) || []).length > 1) return null;
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  else if (!raw.startsWith('+') && digits.length === 9 && digits.startsWith('9')) digits = `51${digits}`;
  if (!/^[1-9]\d{7,14}$/.test(digits)) return null;
  return `+${digits}`;
}
