// Values that survive a reload, but belong to this browser tab only.
// If the browser blocks storage, nothing is saved and the page still works.

export function readSaved<T>(key: string): T | null {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? 'null') as T | null;
  } catch {
    return null;
  }
}

// Saving null deletes what was there.
export function save(key: string, value: object | null): void {
  try {
    if (value) sessionStorage.setItem(key, JSON.stringify(value));
    else sessionStorage.removeItem(key);
  } catch {
    // The value lasts until the next reload.
  }
}
