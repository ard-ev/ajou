/** A number with the decimal separator of the app language (6.3 in English, 6,3 in German). */
export function num(v: number, lng: string, digits = 2): string {
  return new Intl.NumberFormat(lng, { maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(v);
}

/** Same with exactly one decimal, e.g. 3,0 / 3.0. */
/** Frequencies: "8", "6,3", "216,5" — the same everywhere a value is shown. */
export function hz(v: number, lng: string): string {
  const r = Math.round(v * 10) / 10;
  return new Intl.NumberFormat(lng, {
    maximumFractionDigits: 1,
    minimumFractionDigits: Number.isInteger(r) ? 0 : 1,
  }).format(r);
}

export function num1(v: number, lng: string): string {
  return new Intl.NumberFormat(lng, { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(v);
}
