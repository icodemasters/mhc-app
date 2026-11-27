// Маягтын утгуудыг сервер тал дээр шалгах туслах функцууд.

// YYYY-MM-DD хэлбэртэй, бодит огноо мөн эсэх.
export function isIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

// Мөнгөн дүнг тоо болгоно. Хоосон бол null; буруу, сөрөг эсвэл хэт их бол NaN.
export function parseAmount(raw) {
  if (!raw) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return NaN;
  const n = Number(raw);
  return Number.isFinite(n) && n <= 10_000_000 ? n : NaN;
}
