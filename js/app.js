// Main Application Module - Coordinates all functionality
// Author: Emre Cakan (Student ID: 47828)

// Application State
let currentSession = null;
let timerInterval = null;
let deferredPrompt = null;

// DOM Elements
const elements = {
  // Views
  dashboardView: document.getElementById('dashboard-view'),
  activeSessionView: document.getElementById('active-session-view'),
  endSessionView: document.getElementById('end-session-view'),
  historyView: document.getElementById('history-view'),
  
  // Navigation
  navButtons: document.querySelectorAll('.nav-btn'),
  
  // Dashboard
  startSessionBtn: document.getElementById('start-session-btn'),
  activeSessionCard: document.getElementById('active-session-card'),
  activeSessionInfo: document.getElementById('active-session-info'),
  viewActiveSessionBtn: document.getElementById('view-active-session'),
  recentSessionsList: document.getElementById('recent-sessions-list'),
  onlineStatus: document.getElementById('online-status'),
  
  // Active Session
  backToDashboardBtn: document.getElementById('back-to-dashboard'),
  timer: document.getElementById('timer'),
  sessionStartTime: document.getElementById('session-start-time'),
  sessionLocation: document.getElementById('session-location'),
  endSessionBtn: document.getElementById('end-session-btn'),
  
  // End Session
  finalDuration: document.getElementById('final-duration'),
  finalLocation: document.getElementById('final-location'),
  endSessionForm: document.getElementById('end-session-form'),
  sessionDescription: document.getElementById('session-description'),
  sessionPhoto: document.getElementById('session-photo'),
  webcamBtn: document.getElementById('webcam-btn'),
  photoPreview: document.getElementById('photo-preview'),
  previewImage: document.getElementById('preview-image'),
  removePhotoBtn: document.getElementById('remove-photo'),
  cancelEndSessionBtn: document.getElementById('cancel-end-session'),
  
  // History
  sessionsList: document.getElementById('sessions-list'),
  emptyHistory: document.getElementById('empty-history'),
  
  // Banners
  offlineBanner: document.getElementById('offline-banner'),
  installBanner: document.getElementById('install-banner'),
  installBtn: document.getElementById('install-btn'),
  dismissInstallBtn: document.getElementById('dismiss-install'),
  
  // Modal
  sessionModal: document.getElementById('session-modal'),
  closeModalBtn: document.getElementById('close-modal'),
  modalBody: document.getElementById('modal-body')
};

// Initialize Service Worker
function initServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js')
      .then((registration) => {
        console.log('[SW] Service Worker registered:', registration);
        
        // Check for updates
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'activated') {
              console.log('[SW] New service worker activated, reloading...');
              // Optionally reload to get new cache
              // window.location.reload();
            }
          });
        });
      })
      .catch((error) => {
        console.error('[SW] Service Worker registration failed:', error);
      });
  }
}

// Initialize PWA Install Prompt
function initInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    
    // Show install banner if not dismissed
    const dismissed = localStorage.getItem('installBannerDismissed');
    if (!dismissed) {
      elements.installBanner.classList.remove('hidden');
    }
  });

  elements.installBtn?.addEventListener('click', async () => {
    if (!deferredPrompt) {
      return;
    }

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    
    console.log('[PWA] User choice:', outcome);
    deferredPrompt = null;
    elements.installBanner.classList.add('hidden');
  });

  elements.dismissInstallBtn?.addEventListener('click', () => {
    elements.installBanner.classList.add('hidden');
    localStorage.setItem('installBannerDismissed', 'true');
  });
}

// Update online/offline status
function updateOnlineStatus() {
  const isOnline = navigator.onLine;
  
  if (elements.onlineStatus) {
    elements.onlineStatus.textContent = isOnline ? 'Online' : 'Offline';
    elements.onlineStatus.className = `status-badge ${isOnline ? 'online' : 'offline'}`;
  }
  
  if (elements.offlineBanner) {
    if (isOnline) {
      elements.offlineBanner.classList.add('hidden');
    } else {
      elements.offlineBanner.classList.remove('hidden');
    }
  }
}

// View Management
function showView(viewName) {
  // Hide all views
  document.querySelectorAll('.view').forEach(view => {
    view.classList.remove('active');
  });
  
  // Show selected view
  const viewMap = {
    'dashboard': elements.dashboardView,
    'active-session': elements.activeSessionView,
    'end-session': elements.endSessionView,
    'history': elements.historyView
  };
  
  const view = viewMap[viewName];
  if (view) {
    view.classList.add('active');
  }
  
  // Update navigation
  elements.navButtons.forEach(btn => {
    if (btn.dataset.view === viewName) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
}

// Navigation event listeners
elements.navButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    const viewName = btn.dataset.view;
    if (viewName === 'dashboard' && currentSession) {
      showView('active-session');
    } else {
      showView(viewName);
    }
  });
});

elements.backToDashboardBtn?.addEventListener('click', () => {
  showView('dashboard');
});

// Format duration
function formatDuration(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  
  if (hours > 0) {
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// Format date
function formatDate(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  
  if (diffMins < 1) {
    return 'Just now';
  } else if (diffMins < 60) {
    return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
  } else if (diffHours < 24) {
    return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
  } else if (diffDays < 7) {
    return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
  } else {
    return date.toLocaleDateString();
  }
}

// Start Session
async function startSession() {
  // Check if there's already an active session
  const activeSession = await getActiveSession();
  if (activeSession) {
    if (confirm('You have an active session. Do you want to end it and start a new one?')) {
      await endCurrentSession();
    } else {
      // Restore active session and show it
      currentSession = activeSession;
      showView('active-session');
      if (elements.sessionLocation) {
        elements.sessionLocation.textContent = getLocationString(activeSession.location);
      }
      startTimer();
      return;
    }
  }

  // Create new session immediately (don't wait for location)
  currentSession = {
    id: Date.now().toString(),
    startTime: new Date().toISOString(),
    endTime: null,
    description: '',
    location: { latitude: null, longitude: null }, // Will be updated when location is obtained
    photo: null,
    synced: false
  };

  // Save to storage immediately
  await saveSession(currentSession);

  // Start timer immediately
  startTimer();

  // Show active session view immediately
  showView('active-session');
  
  // Show loading state for location
  if (elements.sessionLocation) {
    elements.sessionLocation.textContent = 'Capturing location...';
  }

  // Get location in background (non-blocking)
  console.log('[Session] Requesting location in background...');
  getCurrentLocation().then(location => {
    if (location.error) {
      console.warn('[Session] Location error:', location.error);
      if (location.helpMessage) {
        console.warn('[Session] Solution:', location.helpMessage);
      }
      // Update session with error location
      if (currentSession) {
        currentSession.location = location;
        saveSession(currentSession);
      }
      if (elements.sessionLocation) {
        elements.sessionLocation.textContent = getLocationString(location);
      }
    } else {
      console.log('[Session] Location obtained:', location.latitude, location.longitude);
      // Update session with location
      if (currentSession) {
        currentSession.location = location;
        saveSession(currentSession);
      }
      if (elements.sessionLocation) {
        elements.sessionLocation.textContent = getLocationString(location);
      }
    }
  }).catch(error => {
    console.error('[Session] Failed to get location:', error);
    const errorLocation = { latitude: null, longitude: null, error: error.message };
    if (currentSession) {
      currentSession.location = errorLocation;
      saveSession(currentSession);
    }
    if (elements.sessionLocation) {
      elements.sessionLocation.textContent = getLocationString(errorLocation);
    }
  });

  // Update dashboard
  updateDashboard();
}

// Get active session
async function getActiveSession() {
  const sessions = await getAllSessions();
  return sessions.find(s => !s.endTime);
}

// Start Timer
function startTimer() {
  if (!currentSession) return;

  const startTime = new Date(currentSession.startTime).getTime();
  
  // Update timer immediately
  updateTimer();
  
  // Update start time display
  if (elements.sessionStartTime) {
    const startDate = new Date(currentSession.startTime);
    elements.sessionStartTime.textContent = `Started at ${startDate.toLocaleTimeString()}`;
  }

  // Set interval to update timer every second
  timerInterval = setInterval(() => {
    updateTimer();
  }, 1000);
}

// Update Timer
function updateTimer() {
  if (!currentSession || !elements.timer) return;

  const startTime = new Date(currentSession.startTime).getTime();
  const elapsed = Math.floor((Date.now() - startTime) / 1000);
  
  elements.timer.textContent = formatDuration(elapsed);
}

// Stop Timer
function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

// End Session
function endSession() {
  if (!currentSession) return;

  stopTimer();

  // Calculate final duration
  const startTime = new Date(currentSession.startTime).getTime();
  const endTime = Date.now();
  const duration = Math.floor((endTime - startTime) / 1000);

  // Update end session view
  if (elements.finalDuration) {
    elements.finalDuration.textContent = formatDuration(duration);
  }

  if (elements.finalLocation) {
    elements.finalLocation.textContent = getLocationString(currentSession.location);
  }

  // Clear form
  if (elements.sessionDescription) {
    elements.sessionDescription.value = '';
  }

  if (elements.sessionPhoto) {
    elements.sessionPhoto.value = '';
  }

  if (elements.photoPreview) {
    removeImagePreview(elements.photoPreview);
  }

  // Show end session view
  showView('end-session');
}

// Save Session
async function saveSessionData() {
  if (!currentSession) return;

  const description = elements.sessionDescription?.value.trim();
  if (!description) {
    alert('Please enter a description of what you worked on.');
    return;
  }

  // Get photo if available (from file input or webcam)
  let photo = null;
  const photoFile = elements.sessionPhoto?.files[0];
  if (photoFile) {
    photo = await fileToBase64(photoFile);
  } else if (elements.previewImage?.dataset.base64) {
    // Use webcam photo if available
    photo = elements.previewImage.dataset.base64;
  }

  // Update session
  currentSession.endTime = new Date().toISOString();
  currentSession.description = description;
  currentSession.photo = photo;
  currentSession.synced = false;

  // Save to storage
  await saveSession(currentSession);

  // Clear current session
  currentSession = null;

  // Try to sync
  if (isOnline()) {
    await syncAllSessions();
  }

  // Update UI
  updateDashboard();
  updateHistory();
  updateSyncIndicator();

  // Show dashboard
  showView('dashboard');

  // Show success message
  alert('Session saved successfully!');
}

// End Current Session (without saving)
async function endCurrentSession() {
  if (!currentSession) return;

  stopTimer();
  
  // Mark as ended without description (orphaned session)
  currentSession.endTime = new Date().toISOString();
  currentSession.description = 'Session ended without description';
  currentSession.synced = false;
  
  await saveSession(currentSession);
  currentSession = null;
  
  updateDashboard();
}

// Update Dashboard
async function updateDashboard() {
  // Check for active session
  const activeSession = await getActiveSession();
  
  if (activeSession && elements.activeSessionCard) {
    currentSession = activeSession;
    elements.activeSessionCard.classList.remove('hidden');
    
    const startTime = new Date(activeSession.startTime);
    const elapsed = Math.floor((Date.now() - startTime.getTime()) / 1000);
    
    if (elements.activeSessionInfo) {
      elements.activeSessionInfo.innerHTML = `
        <p><strong>Started:</strong> ${formatDate(activeSession.startTime)}</p>
        <p><strong>Duration:</strong> ${formatDuration(elapsed)}</p>
      `;
    }
    
    // Always restart timer if we have an active session
    // This ensures timer works after page refresh
    stopTimer(); // Clear any existing timer first
    startTimer();
  } else {
    if (elements.activeSessionCard) {
      elements.activeSessionCard.classList.add('hidden');
    }
    currentSession = null;
    stopTimer();
  }

  // Update recent sessions
  await updateRecentSessions();
}

// Update Recent Sessions
async function updateRecentSessions() {
  const sessions = await getAllSessions();
  const recentSessions = sessions.filter(s => s.endTime).slice(0, 5);

  if (elements.recentSessionsList) {
    if (recentSessions.length === 0) {
      elements.recentSessionsList.innerHTML = '<p style="color: var(--text-secondary);">No recent sessions</p>';
    } else {
      elements.recentSessionsList.innerHTML = recentSessions
        .map(session => createSessionItemHTML(session))
        .join('');
    }
  }
}

// Update History
async function updateHistory() {
  const sessions = await getAllSessions();
  const completedSessions = sessions.filter(s => s.endTime);

  if (elements.sessionsList) {
    if (completedSessions.length === 0) {
      elements.sessionsList.innerHTML = '';
      if (elements.emptyHistory) {
        elements.emptyHistory.classList.remove('hidden');
      }
    } else {
      if (elements.emptyHistory) {
        elements.emptyHistory.classList.add('hidden');
      }
      elements.sessionsList.innerHTML = completedSessions
        .map(session => createSessionItemHTML(session))
        .join('');
    }
  }
}

// Create Session Item HTML
function createSessionItemHTML(session) {
  const startTime = new Date(session.startTime);
  const endTime = session.endTime ? new Date(session.endTime) : null;
  const duration = endTime 
    ? Math.floor((endTime.getTime() - startTime.getTime()) / 1000)
    : 0;

  const locationStr = getLocationString(session.location);
  const syncStatus = session.synced ? 'synced' : 'pending';
  const syncText = session.synced ? 'Synced' : 'Pending';

  return `
    <div class="session-item" data-session-id="${session.id}">
      <div class="session-item-header">
        <span class="session-item-date">${formatDate(session.startTime)}</span>
        <span class="session-item-duration">${formatDuration(duration)}</span>
      </div>
      <div class="session-item-description">${session.description || 'No description'}</div>
      <div class="session-item-meta">
        <span>${locationStr}</span>
        <span class="session-sync-status ${syncStatus}">${syncText}</span>
      </div>
      ${session.photo ? `<img src="${session.photo}" alt="Session photo" class="session-item-photo">` : ''}
    </div>
  `;
}

// Show Session Detail Modal
function showSessionModal(sessionId) {
  getSessionById(sessionId).then(session => {
    if (!session) return;

    const startTime = new Date(session.startTime);
    const endTime = session.endTime ? new Date(session.endTime) : null;
    const duration = endTime 
      ? Math.floor((endTime.getTime() - startTime.getTime()) / 1000)
      : 0;

    const locationStr = getLocationString(session.location);
    const syncStatus = session.synced ? 'synced' : 'pending';
    const syncText = session.synced ? 'Synced' : 'Pending';

    if (elements.modalBody) {
      elements.modalBody.innerHTML = `
        <h2>Session Details</h2>
        <div style="margin-top: 20px;">
          <p><strong>Start Time:</strong> ${startTime.toLocaleString()}</p>
          ${endTime ? `<p><strong>End Time:</strong> ${endTime.toLocaleString()}</p>` : ''}
          <p><strong>Duration:</strong> ${formatDuration(duration)}</p>
          <p><strong>Location:</strong> ${locationStr}</p>
          <p><strong>Sync Status:</strong> <span class="session-sync-status ${syncStatus}">${syncText}</span></p>
          <div style="margin-top: 16px;">
            <strong>Description:</strong>
            <p style="margin-top: 8px; color: var(--text-secondary);">${session.description || 'No description'}</p>
          </div>
          ${session.photo ? `
            <div style="margin-top: 16px;">
              <strong>Photo:</strong>
              <img src="${session.photo}" alt="Session photo" style="width: 100%; max-width: 400px; border-radius: 8px; margin-top: 8px;">
            </div>
          ` : ''}
        </div>
      `;
    }

    if (elements.sessionModal) {
      elements.sessionModal.classList.remove('hidden');
    }
  });
}

// Event Listeners
elements.startSessionBtn?.addEventListener('click', startSession);
elements.endSessionBtn?.addEventListener('click', endSession);
elements.cancelEndSessionBtn?.addEventListener('click', () => {
  if (currentSession) {
    showView('active-session');
  } else {
    showView('dashboard');
  }
});

elements.endSessionForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  saveSessionData();
});

elements.sessionPhoto?.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (file) {
    createImagePreview(file, elements.photoPreview, elements.previewImage)
      .then((base64) => {
        // Store base64 in a hidden way for form submission
        if (elements.previewImage) {
          elements.previewImage.dataset.base64 = base64;
        }
      })
      .catch(error => {
        alert(error.message);
        elements.sessionPhoto.value = '';
      });
  }
});

// Webcam button handler
elements.webcamBtn?.addEventListener('click', async () => {
  try {
    const base64Photo = await captureWebcamPhoto();
    // Show preview
    if (elements.previewImage) {
      elements.previewImage.src = base64Photo;
      elements.previewImage.dataset.base64 = base64Photo;
      elements.photoPreview.classList.remove('hidden');
    }
    // Clear file input
    if (elements.sessionPhoto) {
      elements.sessionPhoto.value = '';
    }
  } catch (error) {
    if (error.message !== 'Cancelled') {
      alert('Webcam hatası: ' + error.message);
    }
  }
});

elements.removePhotoBtn?.addEventListener('click', () => {
  if (elements.sessionPhoto) {
    elements.sessionPhoto.value = '';
  }
  if (elements.previewImage) {
    elements.previewImage.dataset.base64 = '';
  }
  removeImagePreview(elements.photoPreview);
});

elements.viewActiveSessionBtn?.addEventListener('click', () => {
  showView('active-session');
});

elements.closeModalBtn?.addEventListener('click', () => {
  if (elements.sessionModal) {
    elements.sessionModal.classList.add('hidden');
  }
});

elements.sessionModal?.addEventListener('click', (e) => {
  if (e.target === elements.sessionModal) {
    elements.sessionModal.classList.add('hidden');
  }
});

// Delegate click events for session items
document.addEventListener('click', (e) => {
  const sessionItem = e.target.closest('.session-item');
  if (sessionItem) {
    const sessionId = sessionItem.dataset.sessionId;
    if (sessionId) {
      showSessionModal(sessionId);
    }
  }
});

// Online/Offline event listeners
window.addEventListener('online', () => {
  updateOnlineStatus();
  syncAllSessions().then(() => {
    updateSyncIndicator();
    updateDashboard();
    updateHistory();
  });
});

window.addEventListener('offline', () => {
  updateOnlineStatus();
});

// Check for forgotten sessions on load
async function checkForgottenSessions() {
  const activeSession = await getActiveSession();
  if (activeSession) {
    const startTime = new Date(activeSession.startTime).getTime();
    const hoursSinceStart = (Date.now() - startTime) / (1000 * 60 * 60);
    
    // If session is older than 8 hours, log a warning
    if (hoursSinceStart > 8) {
      console.warn('[App] Active session is older than 8 hours:', hoursSinceStart.toFixed(1), 'hours');
    }
  }
}

// Global updateUI function for sync module
window.updateUI = function() {
  updateDashboard();
  updateHistory();
  updateSyncIndicator();
};

// Initialize App
async function initApp() {
  console.log('[App] Initializing...');
  
  // Wait for storage to initialize
  await initializeStorage();
  console.log('[App] Storage initialized');
  
  // Initialize service worker
  initServiceWorker();
  
  // Initialize install prompt
  initInstallPrompt();
  
  // Update online status
  updateOnlineStatus();
  
  // Update UI
  await updateDashboard();
  await updateHistory();
  updateSyncIndicator();
  
  // Check for active session and restore timer
  const activeSession = await getActiveSession();
  if (activeSession) {
    currentSession = activeSession;
    // If we're on dashboard, show active session view
    const currentView = document.querySelector('.view.active');
    if (currentView && currentView.id === 'dashboard-view') {
      showView('active-session');
      if (elements.sessionLocation) {
        elements.sessionLocation.textContent = getLocationString(activeSession.location);
      }
    }
    // Start timer for active session
    startTimer();
  }
  
  // Check for forgotten sessions
  await checkForgottenSessions();
  
  console.log('[App] Initialized');
}

// Start app when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

