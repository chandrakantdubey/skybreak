const BLOCKLIST: ReadonlySet<string> = new Set([
  "ASS", "CUM", "DIK", "FAG", "FCK", "FUK", "KKK", "NZI", "SEX", "SHT", "TIT", "WTF",
]);

export function normalizeInitials(value: string): string {
  return value.trim().toUpperCase();
}

export function isValidInitials(value: string): boolean {
  return /^[A-Z]{3}$/.test(value) && !BLOCKLIST.has(value);
}
