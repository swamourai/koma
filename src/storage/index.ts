let db: Promise<IDBDatabase> | undefined;
function database() {
  return (db ??= new Promise((resolve, reject) => {
    const req = indexedDB.open("koma-film-studio", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("studio");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  }));
}
export async function read<T>(key: string): Promise<T | undefined> {
  const d = await database();
  return new Promise((resolve, reject) => {
    const req = d.transaction("studio").objectStore("studio").get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export async function save(key: string, value: unknown) {
  const d = await database();
  return new Promise<void>((resolve, reject) => {
    const tx = d.transaction("studio", "readwrite");
    tx.objectStore("studio").put(value, key);
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    tx.onerror = () => reject(tx.error);
  });
}

/** Apply library edits within a single transaction, including edits from other tabs. */
export async function updateList<T>(
  key: string,
  edit: (values: T[]) => T[],
): Promise<T[]> {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("studio", "readwrite"),
      store = tx.objectStore("studio");
    let updated: T[];
    const request = store.get(key);
    request.onsuccess = () => {
      updated = edit(request.result ?? []);
      store.put(updated, key);
    };
    tx.oncomplete = () => resolve(updated);
    tx.onabort = () => reject(tx.error);
    tx.onerror = () => reject(tx.error);
  });
}
