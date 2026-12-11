// Minimal promise wrapper around IndexedDB. All personal data lives here, on the device.

const DB_NAME = 'my-balance';
const DB_VERSION = 1;

// store name -> { keyPath, indexes }
export const STORES = {
  kv: { keyPath: 'key' },                                 // profile, settings
  food: { keyPath: 'id', indexes: ['date'] },             // food & drink entries
  photos: { keyPath: 'id' },                              // meal photos (Blob)
  steps: { keyPath: 'date' },                             // one record per day
  water: { keyPath: 'id', indexes: ['date'] },
  exercise: { keyPath: 'id', indexes: ['date'] },
  weights: { keyPath: 'id', indexes: ['date'] },
  customFoods: { keyPath: 'id' },
  favourites: { keyPath: 'id' },
  cycles: { keyPath: 'id', indexes: ['start'] },          // sensitive
  cycleDays: { keyPath: 'date' },                         // daily symptoms/mood (sensitive)
};

let dbPromise = null;

export function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in self)) {
      reject(new Error('This browser does not support IndexedDB, so data cannot be saved.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const [name, def] of Object.entries(STORES)) {
        if (!db.objectStoreNames.contains(name)) {
          const os = db.createObjectStore(name, { keyPath: def.keyPath });
          for (const idx of def.indexes || []) os.createIndex(idx, idx);
        }
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('Database upgrade blocked — close other tabs of My Balance.'));
  });
  return dbPromise;
}

function tx(store, mode, fn) {
  return openDB().then((db) => new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const os = t.objectStore(store);
    let result;
    Promise.resolve(fn(os)).then((r) => { result = r; });
    t.oncomplete = () => resolve(result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error || new Error('Transaction aborted'));
  }));
}
const reqP = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

export const uid = () => (self.crypto && crypto.randomUUID)
  ? crypto.randomUUID()
  : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

export async function get(store, key) {
  let out;
  await tx(store, 'readonly', async (os) => { out = await reqP(os.get(key)); });
  return out;
}
export async function put(store, value) {
  await tx(store, 'readwrite', (os) => { os.put(value); });
  return value;
}
export async function putMany(store, values) {
  await tx(store, 'readwrite', (os) => { for (const v of values) os.put(v); });
}
export async function del(store, key) {
  await tx(store, 'readwrite', (os) => { os.delete(key); });
}
export async function all(store) {
  let out;
  await tx(store, 'readonly', async (os) => { out = await reqP(os.getAll()); });
  return out || [];
}
export async function clear(store) {
  await tx(store, 'readwrite', (os) => { os.clear(); });
}
/** Records whose indexed field equals value. */
export async function byIndex(store, index, value) {
  let out;
  await tx(store, 'readonly', async (os) => { out = await reqP(os.index(index).getAll(value)); });
  return out || [];
}
/** Records whose indexed (or key) field is within [from, to] inclusive. */
export async function range(store, index, from, to) {
  let out;
  await tx(store, 'readonly', async (os) => {
    const src = index ? os.index(index) : os;
    out = await reqP(src.getAll(IDBKeyRange.bound(from, to)));
  });
  return out || [];
}

// Key-value helpers
export async function getKV(key, fallback = null) {
  const r = await get('kv', key);
  return r ? r.value : fallback;
}
export async function setKV(key, value) {
  return put('kv', { key, value });
}

/** Ask the browser not to evict our storage (best effort). */
export async function requestPersistence() {
  try {
    if (navigator.storage && navigator.storage.persist) {
      const already = await navigator.storage.persisted();
      if (already) return true;
      return await navigator.storage.persist();
    }
  } catch { /* ignore */ }
  return false;
}

export async function deleteEverything() {
  for (const name of Object.keys(STORES)) await clear(name);
}
