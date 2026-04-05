import { openDB, IDBPDatabase, DBSchema } from 'idb';
import { Workflow } from '../types/workflow';

const isExtension = typeof chrome !== 'undefined' && !!chrome.storage;
const STORE_NAME = 'pcs_items';

// --- KEY/VALUE STORE ---
let kvDbPromise: Promise<IDBPDatabase> | null = null;
async function getKvDB() {
  if (isExtension) return null;
  if (!kvDbPromise) {
    kvDbPromise = openDB('PCS_Studio_DB', 1, {
      upgrade(db) { db.createObjectStore(STORE_NAME); },
    });
  }
  return kvDbPromise;
}

export const StorageProvider = {
  get: async (keys: string | string[]): Promise<any> => {
    if (isExtension) {
      return new Promise((resolve) => { chrome.storage.local.get(keys, resolve); });
    } else {
      const db = await getKvDB();
      if (!db) return {};
      const result: any = {};
      const keyList = Array.isArray(keys) ? keys : (keys ? [keys] : []);
      if (keyList.length === 0) {
        const allKeys = await db.getAllKeys(STORE_NAME);
        for (const key of allKeys) result[key as string] = await db.get(STORE_NAME, key);
        return result;
      }
      for (const key of keyList) result[key] = await db.get(STORE_NAME, key);
      return result;
    }
  },

  set: async (items: Record<string, any>): Promise<void> => {
    if (isExtension) {
      return new Promise((resolve) => { chrome.storage.local.set(items, resolve); });
    } else {
      const db = await getKvDB();
      if (!db) return;
      const tx = db.transaction(STORE_NAME, 'readwrite');
      await Promise.all([
        ...Object.entries(items).map(([key, val]) => tx.store.put(val, key)),
        tx.done
      ]);
      window.dispatchEvent(new CustomEvent('pcs_storage_changed', { detail: items }));
    }
  },

  onChanged: (callback: (changes: any) => void) => {
    if (isExtension) {
      chrome.storage.onChanged.addListener((changes) => {
        const simpleChanges: any = {};
        Object.entries(changes).forEach(([key, val]) => { simpleChanges[key] = val.newValue; });
        callback(simpleChanges);
      });
    } else {
      window.addEventListener('pcs_storage_changed', (e: any) => { callback(e.detail); });
    }
  }
};

// --- WORKFLOW DATABASE (Platinum Tier Binary Outboarding) ---
interface ProcessCaptureDB extends DBSchema {
  workflows: { key: string; value: Workflow; };
  binary_data: { key: string; value: { id: string; blob: string }; };
}

let wfDbPromise: Promise<IDBPDatabase<ProcessCaptureDB>>;

/**
 * Platinum DB Hub: Upgraded identity to LearningContentCreationStudio.
 * If the user has legacy data in 'ProcessCaptureStudio', this provides a bridge.
 */
async function getWorkflowDb() {
  if (!wfDbPromise) {
    // Check if the legacy database exists first
    const databases = await indexedDB.databases();
    const hasLegacy = databases.some(db => db.name === 'ProcessCaptureStudio');
    const dbName = hasLegacy ? 'ProcessCaptureStudio' : 'LearningContentCreationStudio';

    wfDbPromise = openDB<ProcessCaptureDB>(dbName, 2, {
      upgrade(db, oldVersion) {
        if (oldVersion < 1) db.createObjectStore('workflows', { keyPath: 'id' });
        if (oldVersion < 2 && !db.objectStoreNames.contains('binary_data')) {
           db.createObjectStore('binary_data', { keyPath: 'id' });
        }
      },
    });
  }
  return wfDbPromise;
}

export const WorkflowStorage = {
  async saveWorkflow(workflow: Workflow): Promise<void> {
    const db = await getWorkflowDb();
    const tx = db.transaction(['workflows', 'binary_data'], 'readwrite');
    for (const step of workflow.steps) {
      if (step.screenshotDataUrl?.startsWith('data:')) {
        const id = `img_${workflow.id}_${step.id}`;
        await tx.objectStore('binary_data').put({ id, blob: step.screenshotDataUrl });
        step.screenshotDataUrl = `idb://${id}`;
      }
      if (step.videoDataUrl?.startsWith('data:')) {
        const id = `vid_${workflow.id}_${step.id}`;
        await tx.objectStore('binary_data').put({ id, blob: step.videoDataUrl });
        step.videoDataUrl = `idb://${id}`;
      }
    }
    await tx.objectStore('workflows').put(workflow);
    await tx.done;
  },

  async getWorkflow(id: string): Promise<Workflow | undefined> {
    const db = await getWorkflowDb();
    const workflow = await db.get('workflows', id);
    if (workflow) {
      // Re-inline binaries for the UI session
      for (const step of workflow.steps) {
        if (step.screenshotDataUrl?.startsWith('idb://')) {
          const binId = step.screenshotDataUrl.replace('idb://', '');
          const bin = await db.get('binary_data', binId);
          if (bin) step.screenshotDataUrl = bin.blob;
        }
        if (step.videoDataUrl?.startsWith('idb://')) {
          const binId = step.videoDataUrl.replace('idb://', '');
          const bin = await db.get('binary_data', binId);
          if (bin) step.videoDataUrl = bin.blob;
        }
      }
    }
    return workflow;
  },

  async getAllWorkflows(): Promise<Workflow[]> {
    const db = await getWorkflowDb();
    return await db.getAll('workflows');
  },

  async deleteWorkflow(id: string): Promise<void> {
    const db = await getWorkflowDb();
    const tx = db.transaction(['workflows', 'binary_data'], 'readwrite');
    const workflow = await tx.objectStore('workflows').get(id);
    if (workflow) {
      for (const step of workflow.steps) {
        await tx.objectStore('binary_data').delete(`img_${id}_${step.id}`);
        await tx.objectStore('binary_data').delete(`vid_${id}_${step.id}`);
      }
    }
    await tx.objectStore('workflows').delete(id);
    await tx.done;
  }
};
