export function load<T>(key: string): T | null {
  try {
    const stored = localStorage.getItem(key);
    return stored === null ? null : JSON.parse(stored) as T;
  } catch {
    return null;
  }
}

export function save(key: string, data: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    return;
  }
}
