/**
 * Reads a whole number the way people type it: "1,500", "1 500",
 * "1,50,000" or "1'500" all mean the same thing.
 * Empty → undefined (so the form says "… is required"); anything else that
 * isn't a number → NaN (so the form says "must be a number").
 */
export function parseWholeNumber(value: string): number | undefined {
  const cleaned = value.trim().replace(/[\s,'’_]/g, "");
  if (cleaned === "") return undefined;
  return /^[+-]?\d+(\.\d+)?$/.test(cleaned) ? Number(cleaned) : Number.NaN;
}
