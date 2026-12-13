import { AppSettings, ProjectRecord } from '@/src/types/coloring';

const DB_NAME = 'colorjoy_db';
const DB_VERSION = 2;
const STORE_PROJECTS = 'projects';
const STORE_SETTINGS = 'settings';
const STORE_THUMB_CACHE = 'thumb_cache';

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'en',
  soundEnabled: false,
  musicEnabled: true,
  musicVolume: 0.55,
  vibrationEnabled: true,
  theme: 'pastel-sky',
  showNumbersDefault: true,
  starsTotal: 0,
};

let dbPromise: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser environment.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        const store = db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
        store.createIndex('updatedAt', 'updatedAt', { unique: false });
        store.createIndex('builtInId', 'builtInId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_THUMB_CACHE)) {
        db.createObjectStore(STORE_THUMB_CACHE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Failed to open PrismArt database.'));
    };
  });
  return dbPromise;
}

export async function getAllProjects(): Promise<ProjectRecord[]> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readonly');
      const store = tx.objectStore(STORE_PROJECTS);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = (req.result as ProjectRecord[]) || [];
        list.sort((a, b) => b.updatedAt - a.updatedAt);
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('IndexedDB getAllProjects error:', err);
    return [];
  }
}

export async function getProjectById(id: string): Promise<ProjectRecord | null> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readonly');
      const req = tx.objectStore(STORE_PROJECTS).get(id);
      req.onsuccess = () => resolve((req.result as ProjectRecord) || null);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('IndexedDB getProjectById error:', err);
    return null;
  }
}

export async function saveProject(project: ProjectRecord): Promise<{ ok: boolean; error?: string }> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite');
      tx.objectStore(STORE_PROJECTS).put(project);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to save project'));
    });
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Storage quota exceeded';
    console.error('IndexedDB saveProject error:', err);
    return { ok: false, error: msg };
  }
}

export async function deleteProject(id: string): Promise<boolean> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite');
      tx.objectStore(STORE_PROJECTS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return true;
  } catch (err) {
    console.error('IndexedDB deleteProject error:', err);
    return false;
  }
}

export async function getSettings(): Promise<AppSettings> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_SETTINGS, 'readonly');
      const req = tx.objectStore(STORE_SETTINGS).get('app_settings');
      req.onsuccess = () => {
        const val = req.result as { key: string; value: Partial<AppSettings> } | undefined;
        resolve({ ...DEFAULT_SETTINGS, ...(val?.value ?? {}) });
      };
      req.onerror = () => resolve({ ...DEFAULT_SETTINGS });
    });
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SETTINGS, 'readwrite');
      tx.objectStore(STORE_SETTINGS).put({ key: 'app_settings', value: settings });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.error('IndexedDB saveSettings error:', err);
  }
}

export async function clearAllProjects(): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite');
      tx.objectStore(STORE_PROJECTS).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.error('IndexedDB clearAllProjects error:', err);
  }
}

export async function getStorageInfo(): Promise<{
  projectCount: number;
  usedMB: string;
  quotaMB: string;
}> {
  const projects = await getAllProjects();
  let usedBytes = 0;
  let quotaBytes = 0;
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      usedBytes = est.usage ?? 0;
      quotaBytes = est.quota ?? 0;
    }
  } catch {
    // Fallback below
  }
  if (usedBytes === 0 && projects.length > 0) {
    for (const p of projects) {
      usedBytes += (p.thumbnailDataUrl?.length ?? 0) * 1.3;
      if (p.photoData) {
        usedBytes +=
          p.photoData.regionMapBuffer.byteLength +
          p.photoData.outlineMaskBuffer.byteLength +
          (p.photoData.originalDataUrl?.length ?? 0);
      }
    }
  }
  return {
    projectCount: projects.length,
    usedMB: (usedBytes / (1024 * 1024)).toFixed(2),
    quotaMB: quotaBytes > 0 ? (quotaBytes / (1024 * 1024)).toFixed(0) : 'Local',
  };
}

export async function getCachedThumb(id: string): Promise<string | null> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_THUMB_CACHE, 'readonly');
      const req = tx.objectStore(STORE_THUMB_CACHE).get(id);
      req.onsuccess = () => {
        const rec = req.result as { id: string; dataUrl: string } | undefined;
        resolve(rec?.dataUrl || null);
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function setCachedThumb(id: string, dataUrl: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_THUMB_CACHE, 'readwrite');
      tx.objectStore(STORE_THUMB_CACHE).put({ id, dataUrl });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore cache write errors cleanly
  }
}
