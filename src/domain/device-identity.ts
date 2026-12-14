// Fecha y hora: 2026-12-09 17:27:05-04:00 (America/Caracas)
// Identidad canónica única de dispositivo compartida entre subdominios (*.esmasbarato.com)
// y el Service Worker mediante Cookie raíz + IndexedDB + localStorage.

export const DEVICE_ID_STORAGE_KEY = 'encatia_device_id_v1';
export const DEVICE_ID_COOKIE_NAME = 'esmb_device_id';
const IDB_NAME = 'esmb_push_idb';
const IDB_STORE = 'identity';
const IDB_KEY = 'canonical_device_id';

let memoryCanonicalDeviceId: string | null = null;

export function isValidDeviceId(value: string | null | undefined): value is string {
  return typeof value === 'string' && value.startsWith('dev_') && value.length >= 10;
}

export function generateCanonicalDeviceId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `dev_${crypto.randomUUID()}`;
  }
  const ts = Date.now().toString(36);
  const randA = Math.random().toString(36).slice(2, 10);
  const randB = Math.random().toString(36).slice(2, 10);
  return `dev_${ts}_${randA}${randB}`;
}

export function readDeviceIdCookie(): string | null {
  if (typeof document === 'undefined' || !document.cookie) return null;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    if (key === DEVICE_ID_COOKIE_NAME) {
      const val = decodeURIComponent(part.slice(idx + 1).trim());
      if (isValidDeviceId(val)) return val;
    }
  }
  return null;
}

export function writeDeviceIdCookie(deviceId: string): void {
  if (typeof document === 'undefined' || !isValidDeviceId(deviceId)) return;
  try {
    const host = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
    const isRootEsMasBarato =
      host === 'esmasbarato.com' || host.endsWith('.esmasbarato.com');
    const isHttps =
      typeof window !== 'undefined' && window.location.protocol === 'https:';
    const domainAttr = isRootEsMasBarato ? '; Domain=.esmasbarato.com' : '';
    const secureAttr = isHttps ? '; Secure' : '';
    document.cookie = `${DEVICE_ID_COOKIE_NAME}=${encodeURIComponent(deviceId)}; Path=/; Max-Age=31536000; SameSite=Lax${domainAttr}${secureAttr}`;
  } catch {
    // ignore cookie errors in restricted contexts
  }
}

function openIdentityDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function readDeviceIdFromIndexedDb(): Promise<string | null> {
  const db = await openIdentityDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const getReq = store.get(IDB_KEY);
      getReq.onsuccess = () => {
        const val = typeof getReq.result === 'string' ? getReq.result : null;
        db.close();
        resolve(isValidDeviceId(val) ? val : null);
      };
      getReq.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function writeDeviceIdToIndexedDb(deviceId: string): Promise<void> {
  if (!isValidDeviceId(deviceId)) return;
  const db = await openIdentityDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(deviceId, IDB_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

/**
 * Sincroniza de forma síncrona el canonical_device_id entre memoria, Cookie raíz y localStorage,
 * y de forma asíncrona en IndexedDB para el Service Worker.
 */
export function persistCanonicalDeviceId(deviceId: string): void {
  if (!isValidDeviceId(deviceId)) return;
  memoryCanonicalDeviceId = deviceId;
  writeDeviceIdCookie(deviceId);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, deviceId);
    } catch {
      // ignore quota errors
    }
  }
  void writeDeviceIdToIndexedDb(deviceId);
}

/**
 * Resolución síncrona prioritaria: Cookie raíz (.esmasbarato.com) -> localStorage -> memoria -> nuevo UUID.
 */
export function getCanonicalDeviceIdSync(): string {
  const fromCookie = readDeviceIdCookie();
  if (fromCookie) {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        if (window.localStorage.getItem(DEVICE_ID_STORAGE_KEY) !== fromCookie) {
          window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, fromCookie);
        }
      } catch {
        // ignore
      }
    }
    memoryCanonicalDeviceId = fromCookie;
    return fromCookie;
  }

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const fromStorage = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
      if (isValidDeviceId(fromStorage)) {
        memoryCanonicalDeviceId = fromStorage;
        writeDeviceIdCookie(fromStorage);
        return fromStorage;
      }
    } catch {
      // ignore
    }
  }

  if (isValidDeviceId(memoryCanonicalDeviceId)) {
    persistCanonicalDeviceId(memoryCanonicalDeviceId);
    return memoryCanonicalDeviceId;
  }

  const created = generateCanonicalDeviceId();
  persistCanonicalDeviceId(created);
  return created;
}

/**
 * Hidratación asíncrona al iniciar la app: si Cookie/localStorage se limpiaron pero IndexedDB
 * conserva el canonical_device_id, lo restaura automáticamente.
 */
export async function hydrateCanonicalDeviceId(): Promise<string> {
  const fromCookie = readDeviceIdCookie();
  if (fromCookie) {
    persistCanonicalDeviceId(fromCookie);
    return fromCookie;
  }

  const fromIdb = await readDeviceIdFromIndexedDb();
  if (fromIdb) {
    persistCanonicalDeviceId(fromIdb);
    return fromIdb;
  }

  const resolved = getCanonicalDeviceIdSync();
  await writeDeviceIdToIndexedDb(resolved);
  return resolved;
}
