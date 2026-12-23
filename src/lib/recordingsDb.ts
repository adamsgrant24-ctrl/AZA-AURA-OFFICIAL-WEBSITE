export interface SavedClipMeta {
  id: string;
  title: string;
  caption: string;
  aspect: "16:9" | "9:16";
  resolution: string;
  durationSec: number;
  sizeBytes: number;
  mimeType: string;
  createdAt: string;
  posterDataUrl: string;
}

export interface SavedClipRecord extends SavedClipMeta {
  videoBlob: Blob;
}

const DB_NAME = "aza_aura_recordings";
const DB_VERSION = 1;
const STORE_NAME = "clips";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Could not open local clip storage."));
  });
}

export async function listSavedClips(): Promise<SavedClipRecord[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => {
      const items = (req.result || []) as SavedClipRecord[];
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      resolve(items);
    };
    req.onerror = () => reject(req.error || new Error("Failed to read saved clips."));
    tx.oncomplete = () => db.close();
  });
}

export async function saveClip(clip: SavedClipRecord): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(clip);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error || new Error("Failed to save clip locally."));
    tx.oncomplete = () => db.close();
  });
}

export async function updateClipMeta(
  id: string,
  patch: Partial<Pick<SavedClipMeta, "title" | "caption">>,
): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const getReq = store.get(id);
    getReq.onsuccess = () => {
      const existing = getReq.result as SavedClipRecord | undefined;
      if (!existing) {
        resolve();
        return;
      }
      const putReq = store.put({ ...existing, ...patch });
      putReq.onsuccess = () => resolve();
      putReq.onerror = () => reject(putReq.error || new Error("Failed to update clip."));
    };
    getReq.onerror = () => reject(getReq.error || new Error("Clip not found."));
    tx.oncomplete = () => db.close();
  });
}

export async function deleteSavedClip(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error || new Error("Failed to delete clip."));
    tx.oncomplete = () => db.close();
  });
}
