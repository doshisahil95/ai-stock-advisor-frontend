/**
 * Exact decimal-string helpers for money displayed in the UI.
 *
 * API money values are decimal strings (e.g. "81337.10"). We convert them to
 * integer paise before summing so a displayed tax adjustment total cannot drift
 * by a paisa due to binary floating-point accumulation.
 */

/** Convert a decimal rupee string to integer paise, or null if invalid.
 *
 * Accepts an optional sign, digits with optional leading zeros, and at most two
 * decimal places. More precision is rejected rather than silently rounded.
 */
export function rupeesToPaise(value: string | number | null | undefined): number | null {
    if (value === null || value === undefined) return null;
    const text = String(value).trim();
    if (!/^[+-]?\d+(?:\.\d{1,2})?$/.test(text)) return null;
    const negative = text.startsWith("-");
    const unsigned = text.replace(/^[+-]/, "");
    const [whole, fraction = ""] = unsigned.split(".");
    const paise = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
    if (!Number.isSafeInteger(paise)) return null;
    return negative ? -paise : paise;
}

/** Sum decimal rupee strings in integer paise. Returns null if any value is invalid. */
export function sumRupeesToPaise(
    values: Array<string | number | null | undefined>
): number | null {
    let total = 0;
    for (const value of values) {
        const paise = rupeesToPaise(value);
        if (paise === null) return null;
        total += paise;
        if (!Number.isSafeInteger(total)) return null;
    }
    return total;
}

/** Format integer paise as a plain rupee decimal string (two places). */
export function paiseToRupees(paise: number): string {
    const sign = paise < 0 ? "-" : "";
    const abs = Math.abs(paise);
    return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}