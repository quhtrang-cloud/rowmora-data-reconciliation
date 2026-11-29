
import type { ParsedFile } from "../features/upload/UploadPage";
import type { ColumnMapping } from "./compareRows";

export type SavedWorkspace = {
  version: 1;
  savedAt: number;
  sources: ParsedFile[];
  settings: {
    isSwapped: boolean;
    matchingColumn: string;
    matchingColumnB: string;
    columnMappings: ColumnMapping[];
  };
};

const DB_NAME = "rowmora";
const STORE_NAME = "workspaces";
const WORKSPACE_KEY = "current";
const DB_VERSION = 1;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveWorkspace(
  workspace: SavedWorkspace
): Promise<void> {
  const db = await openDatabase();

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");

      transaction.objectStore(STORE_NAME).put(
        workspace,
        WORKSPACE_KEY
      );

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export async function loadWorkspace(): Promise<SavedWorkspace | null> {
  const db = await openDatabase();

  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).get(WORKSPACE_KEY);

      request.onsuccess = () => {
        const value = request.result as SavedWorkspace | undefined;
        resolve(value?.version === 1 ? value : null);
      };

      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

export async function clearWorkspace(): Promise<void> {
  const db = await openDatabase();

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");

      transaction.objectStore(STORE_NAME).delete(WORKSPACE_KEY);

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}
