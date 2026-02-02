// Storage Module - Handles local storage of sessions using IndexedDB
// Falls back to localStorage if IndexedDB is not available

const DB_NAME = 'WorkLoggerDB';
const DB_VERSION = 1;
const STORE_NAME = 'sessions';

let db = null;

// Initialize IndexedDB
function initDB() {
  return new Promise((resolve, reject) => {
    // Check if IndexedDB is available
    if (!window.indexedDB) {
      console.warn('IndexedDB not available, falling back to localStorage');
      resolve(null);
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      console.error('IndexedDB error:', request.error);
      resolve(null); // Fallback to localStorage
    };

    request.onsuccess = () => {
      db = request.result;
      console.log('[Storage] IndexedDB initialized');
      
      // Migrate localStorage data to IndexedDB if needed
      migrateLocalStorageToIndexedDB().then(() => {
        resolve(db);
      });
    };

    request.onupgradeneeded = (event) => {
      const database = event.target.result;
      
      // Create object store if it doesn't exist
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        const objectStore = database.createObjectStore(STORE_NAME, { keyPath: 'id' });
        objectStore.createIndex('startTime', 'startTime', { unique: false });
        objectStore.createIndex('synced', 'synced', { unique: false });
      }
    };
  });
}

// Migrate localStorage to IndexedDB
async function migrateLocalStorageToIndexedDB() {
  if (!db) return;
  
  try {
    const localSessions = getAllSessionsFromLocalStorage();
    if (localSessions.length === 0) return;
    
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    
    // Check if IndexedDB is empty
    const countRequest = store.count();
    countRequest.onsuccess = () => {
      if (countRequest.result === 0 && localSessions.length > 0) {
        console.log('[Storage] Migrating', localSessions.length, 'sessions from localStorage to IndexedDB');
        localSessions.forEach(session => {
          store.put(session);
        });
      }
    };
  } catch (error) {
    console.error('[Storage] Migration error:', error);
  }
}

// Save session to storage
async function saveSession(session) {
  // Always save to localStorage first (fast and reliable)
  saveToLocalStorage(session);
  
  // Also save to IndexedDB if available
  if (db) {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(session);

      request.onsuccess = () => {
        console.log('[Storage] Session saved to IndexedDB:', session.id);
        resolve(session);
      };
      request.onerror = () => {
        console.error('Error saving to IndexedDB:', request.error);
        // Already saved to localStorage, so resolve anyway
        resolve(session);
      };
    });
  } else {
    // Only localStorage available
    console.log('[Storage] Session saved to localStorage:', session.id);
    return session;
  }
}

// Save to localStorage (fallback)
function saveToLocalStorage(session) {
  try {
    const sessions = getAllSessionsFromLocalStorage();
    const index = sessions.findIndex(s => s.id === session.id);
    
    if (index >= 0) {
      sessions[index] = session;
    } else {
      sessions.push(session);
    }
    
    localStorage.setItem('workSessions', JSON.stringify(sessions));
    return session;
  } catch (error) {
    console.error('Error saving to localStorage:', error);
    throw error;
  }
}

// Get all sessions from localStorage
function getAllSessionsFromLocalStorage() {
  try {
    const data = localStorage.getItem('workSessions');
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Error reading from localStorage:', error);
    return [];
  }
}

// Get all sessions
async function getAllSessions() {
  // Always check localStorage first (most reliable)
  const localSessions = getAllSessionsFromLocalStorage();
  
  if (db) {
    // Also get from IndexedDB and merge
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const index = store.index('startTime');
      const request = index.getAll();

      request.onsuccess = () => {
        const indexedSessions = request.result || [];
        
        // Merge sessions, prefer IndexedDB but fallback to localStorage
        const sessionMap = new Map();
        
        // Add IndexedDB sessions
        indexedSessions.forEach(s => sessionMap.set(s.id, s));
        
        // Add localStorage sessions (may have newer data)
        localSessions.forEach(s => {
          const existing = sessionMap.get(s.id);
          if (!existing || new Date(s.startTime) > new Date(existing.startTime)) {
            sessionMap.set(s.id, s);
          }
        });
        
        const allSessions = Array.from(sessionMap.values());
        // Sort by startTime descending (newest first)
        allSessions.sort((a, b) => new Date(b.startTime) - new Date(a.startTime));
        
        console.log('[Storage] Loaded', allSessions.length, 'sessions');
        resolve(allSessions);
      };

      request.onerror = () => {
        console.error('Error reading from IndexedDB:', request.error);
        // Fallback to localStorage
        console.log('[Storage] Using localStorage:', localSessions.length, 'sessions');
        resolve(localSessions);
      };
    });
  } else {
    // Only localStorage available
    console.log('[Storage] Using localStorage:', localSessions.length, 'sessions');
    return localSessions;
  }
}

// Get session by ID
async function getSessionById(id) {
  if (db) {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(id);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        console.error('Error reading from IndexedDB:', request.error);
        // Fallback to localStorage
        const sessions = getAllSessionsFromLocalStorage();
        resolve(sessions.find(s => s.id === id));
      };
    });
  } else {
    const sessions = getAllSessionsFromLocalStorage();
    return sessions.find(s => s.id === id);
  }
}

// Get unsynced sessions
async function getUnsyncedSessions() {
  const allSessions = await getAllSessions();
  return allSessions.filter(session => !session.synced);
}

// Update session sync status
async function markSessionAsSynced(sessionId) {
  const session = await getSessionById(sessionId);
  if (session) {
    session.synced = true;
    await saveSession(session);
  }
}

// Delete session
async function deleteSession(sessionId) {
  if (db) {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(sessionId);

      request.onsuccess = () => resolve();
      request.onerror = () => {
        console.error('Error deleting from IndexedDB:', request.error);
        // Fallback to localStorage
        deleteFromLocalStorage(sessionId);
        resolve();
      };
    });
  } else {
    deleteFromLocalStorage(sessionId);
  }
}

// Delete from localStorage
function deleteFromLocalStorage(sessionId) {
  try {
    const sessions = getAllSessionsFromLocalStorage();
    const filtered = sessions.filter(s => s.id !== sessionId);
    localStorage.setItem('workSessions', JSON.stringify(filtered));
  } catch (error) {
    console.error('Error deleting from localStorage:', error);
  }
}

// Storage initialization promise
let storageInitPromise = null;

// Initialize storage on load
function initializeStorage() {
  if (!storageInitPromise) {
    storageInitPromise = initDB();
  }
  return storageInitPromise;
}

// Initialize storage immediately
initializeStorage();

