/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ConversationState } from '../types';

const DB_NAME = 'mama_intake_db';
const STORE_NAME = 'in_progress_sessions';
const DB_VERSION = 1;

/**
 * Open the IndexedDB connection
 */
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = (event) => {
      resolve((event.target as IDBOpenDBRequest).result);
    };

    request.onerror = (event) => {
      reject((event.target as IDBOpenDBRequest).error);
    };
  });
}

/**
 * Save an in-progress session to IndexedDB
 */
export async function saveSessionToIndexedDB(conversation: ConversationState): Promise<void> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      
      // Store a shallow-copy of the conversation status under a fixed key "active_session"
      // to make retrieval ultra-fast and reliable on app reload
      const record = {
        id: 'active_session',
        data: conversation,
        timestamp: new Date().toISOString()
      };

      const request = store.put(record);

      request.onsuccess = () => resolve();
      request.onerror = (event) => reject((event.target as IDBRequest).error);
    });
  } catch (error) {
    console.error('IndexedDB error saving session:', error);
  }
}

/**
 * Get the in-progress session from IndexedDB
 */
export async function getSessionFromIndexedDB(): Promise<ConversationState | null> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get('active_session');

      request.onsuccess = (event) => {
        const result = (event.target as IDBRequest).result;
        if (result && result.data) {
          resolve(result.data as ConversationState);
        } else {
          resolve(null);
        }
      };

      request.onerror = (event) => reject((event.target as IDBRequest).error);
    });
  } catch (error) {
    console.error('IndexedDB error getting session:', error);
    return null;
  }
}

/**
 * Clear the session from IndexedDB when submitted or closed
 */
export async function clearSessionFromIndexedDB(): Promise<void> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete('active_session');

      request.onsuccess = () => resolve();
      request.onerror = (event) => reject((event.target as IDBRequest).error);
    });
  } catch (error) {
    console.error('IndexedDB error clearing session:', error);
  }
}
