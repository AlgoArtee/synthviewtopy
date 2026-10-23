/** Optional preferences/legacy mirrors must never block authoritative saves. */
export function readLocalStorage(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

export function writeLocalStorage(key: string, value: string): boolean {
  try { localStorage.setItem(key, value); return true; } catch { return false; }
}

export function removeLocalStorage(key: string): boolean {
  try { localStorage.removeItem(key); return true; } catch { return false; }
}
