const RUPEES = /^\d{1,7}(\.\d{1,2})?$/;

/** "150.50" -> 15050 paise, exact: no float arithmetic on the cents. Null when it is not an amount. */
export function rupeesToPaise(s: string): number | null {
  const t = s.trim();
  if (!RUPEES.test(t)) return null;
  const [r, c = ""] = t.split(".");
  return Number(r) * 100 + Number(c.padEnd(2, "0"));
}
