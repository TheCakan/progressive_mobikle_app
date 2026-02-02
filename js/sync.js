// Sync Module - Handles online synchronization of sessions

// API Configuration
// Uses config from js/config.js or window.API_CONFIG
const API_CONFIG = window.API_CONFIG || {
  baseUrl: 'http://localhost:3000/api',
  apiKey: null,
  timeout: 10000
};

// Get API endpoint
function getSyncEndpoint() {
  return `${API_CONFIG.baseUrl}/sessions`;
}

// Get request headers
function getRequestHeaders() {
  const headers = {
    'Content-Type': 'application/json',
  };
  
  // Add API key if configured
  if (API_CONFIG.apiKey) {
    headers['X-API-Key'] = API_CONFIG.apiKey;
  }
  
  // Add Authorization header if token exists
  const authToken = localStorage.getItem('authToken');
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }
  
  return headers;
}

// Check if online
function isOnline() {
  return navigator.onLine;
}

// POST request to server with timeout
async function syncSessionToServer(session) {
  const endpoint = getSyncEndpoint();
  const headers = getRequestHeaders();
  
  console.log('[Sync] ===== Starting sync =====');
  console.log('[Sync] Session ID:', session.id);
  console.log('[Sync] Endpoint:', endpoint);
  console.log('[Sync] Online status:', navigator.onLine);
  console.log('[Sync] Headers:', headers);
  
  // Check if online
  if (!navigator.onLine) {
    console.error('[Sync] Device is offline');
    throw new Error('Device is offline. Please check your connection.');
  }
  
  // Create abort controller for timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_CONFIG.timeout);
  
  try {
    console.log('[Sync] Sending POST request...');
    console.log('[Sync] Request URL:', endpoint);
    console.log('[Sync] Request method: POST');
    console.log('[Sync] Request headers:', JSON.stringify(headers, null, 2));
    console.log('[Sync] Request body size:', JSON.stringify(session).length, 'bytes');
    
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(session),
      signal: controller.signal,
      mode: 'cors' // Explicitly set CORS mode
    });

    clearTimeout(timeoutId);
    
    console.log('[Sync] Response status:', response.status);
    console.log('[Sync] Response ok:', response.ok);

    // Handle different response statuses
    if (!response.ok) {
      const errorText = await response.text();
      console.error('[Sync] Response error text:', errorText);
      let errorMessage = `HTTP error! status: ${response.status}`;
      
      try {
        const errorData = JSON.parse(errorText);
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch (e) {
        errorMessage = errorText || errorMessage;
      }
      
      // Handle authentication errors
      if (response.status === 401 || response.status === 403) {
        console.error('[Sync] Authentication failed');
        localStorage.removeItem('authToken');
        throw new Error('Authentication failed. Please log in again.');
      }
      
      // Handle server errors
      if (response.status >= 500) {
        throw new Error('Server error. Please try again later.');
      }
      
      throw new Error(errorMessage);
    }

    const result = await response.json();
    console.log('[Sync] Session synced successfully:', session.id);
    console.log('[Sync] Response:', result);
    return result;
    
  } catch (error) {
    clearTimeout(timeoutId);
    
    console.error('[Sync] ===== Sync Error =====');
    console.error('[Sync] Error name:', error.name);
    console.error('[Sync] Error message:', error.message);
    console.error('[Sync] Error stack:', error.stack);
    
    if (error.name === 'AbortError') {
      console.error('[Sync] Request timeout');
      throw new Error('Request timeout. Backend server may not be responding. Check if backend is running.');
    }
    
    if (error.name === 'TypeError' && (error.message.includes('fetch') || error.message.includes('Failed to fetch'))) {
      console.error('[Sync] Network error - Backend server may not be running');
      console.error('[Sync] Backend URL:', endpoint);
      console.error('[Sync] Make sure backend is running: cd backend && npm start');
      console.error('[Sync] Make sure backend is listening on 0.0.0.0 (not just localhost)');
      throw new Error(`Network error. Cannot reach backend at ${endpoint}. Make sure backend is running and accessible.`);
    }
    
    // CORS errors
    if (error.message.includes('CORS') || error.message.includes('cors')) {
      console.error('[Sync] CORS error');
      console.error('[Sync] Backend URL:', endpoint);
      console.error('[Sync] Make sure backend CORS is configured correctly');
      throw new Error('CORS error. Make sure backend CORS is enabled for this origin.');
    }
    
    console.error('[Sync] Unknown error:', error);
    throw error;
  }
}

// Test backend connection
async function testBackendConnection() {
  const baseUrl = API_CONFIG.baseUrl.replace('/api', '');
  const healthUrl = `${baseUrl}/api/health`;
  
  try {
    console.log('[Sync] Testing backend connection:', healthUrl);
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    
    const response = await fetch(healthUrl, {
      method: 'GET',
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    if (response.ok) {
      const data = await response.json();
      console.log('[Sync] Backend is reachable:', data);
      return true;
    } else {
      console.warn('[Sync] Backend responded with status:', response.status);
      return false;
    }
  } catch (error) {
    if (error.name === 'AbortError') {
      console.error('[Sync] Backend connection timeout');
    } else {
      console.error('[Sync] Backend connection test failed:', error);
    }
    console.error('[Sync] Backend URL:', healthUrl);
    console.error('[Sync] Make sure backend is running: cd backend && npm start');
    console.error('[Sync] Make sure backend is listening on 0.0.0.0 (not just localhost)');
    return false;
  }
}

// Sync all unsynced sessions
async function syncAllSessions() {
  if (!isOnline()) {
    console.log('[Sync] Offline - cannot sync');
    return { success: false, synced: 0, error: 'Offline' };
  }

  // Test backend connection first (but don't fail if test fails, try sync anyway)
  const backendReachable = await testBackendConnection();
  if (!backendReachable) {
    console.warn('[Sync] Backend connection test failed, but will try sync anyway');
  }

  try {
    const unsyncedSessions = await getUnsyncedSessions();
    
    if (unsyncedSessions.length === 0) {
      console.log('[Sync] No unsynced sessions');
      return { success: true, synced: 0 };
    }

    console.log(`[Sync] Syncing ${unsyncedSessions.length} session(s)`);

    // Sync sessions sequentially to avoid overwhelming the server
    // and to handle errors more gracefully
    let syncedCount = 0;
    let failedCount = 0;
    const errors = [];

    for (const session of unsyncedSessions) {
      try {
        await syncSessionToServer(session);
        await markSessionAsSynced(session.id);
        syncedCount++;
        console.log(`[Sync] Successfully synced session ${session.id}`);
      } catch (error) {
        failedCount++;
        errors.push({ sessionId: session.id, error: error.message });
        console.error(`[Sync] Failed to sync session ${session.id}:`, error);
        // Continue with next session instead of stopping
      }
    }

    console.log(`[Sync] Sync complete: ${syncedCount} succeeded, ${failedCount} failed`);

    return { 
      success: failedCount === 0, 
      synced: syncedCount, 
      failed: failedCount,
      errors: errors.length > 0 ? errors : undefined
    };
  } catch (error) {
    console.error('[Sync] Error during sync:', error);

    return { success: false, synced: 0, error: error.message };
  }
}

// Update sync indicator in UI
function updateSyncIndicator() {
  getUnsyncedSessions().then(unsynced => {
    const indicator = document.getElementById('sync-indicator');
    if (indicator) {
      if (unsynced.length > 0) {
        indicator.textContent = `${unsynced.length} Pending`;
        indicator.classList.add('pending');
      } else {
        indicator.textContent = 'Synced';
        indicator.classList.remove('pending');
      }
    }
  });
}

// Listen for online/offline events
window.addEventListener('online', () => {
  console.log('[Sync] Online - attempting to sync');
  syncAllSessions().then(() => {
    updateSyncIndicator();
    // Trigger UI update if needed
    if (typeof updateUI === 'function') {
      updateUI();
    }
  });
});

window.addEventListener('offline', () => {
  console.log('[Sync] Offline');
});

// Auto-sync on load if online
if (isOnline()) {
  // Wait a bit for the app to initialize
  setTimeout(() => {
    syncAllSessions().then(() => {
      updateSyncIndicator();
    });
  }, 1000);
}

