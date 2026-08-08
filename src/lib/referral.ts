/** Referral attribution storage shared by /join and the silent claimer. */

const REF_STORAGE_KEY = "zorbi_ref";

export function readStoredReferral(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(REF_STORAGE_KEY);
}

export function storeReferral(code: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(REF_STORAGE_KEY, code);
}

export function clearStoredReferral(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(REF_STORAGE_KEY);
}
