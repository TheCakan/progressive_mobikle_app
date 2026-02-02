// API Configuration
// Auto-detect local IP for mobile devices, use localhost for same-machine access

function getLocalIP() {
  // Try to get from current location if on network
  const hostname = window.location.hostname;
  if (hostname !== 'localhost' && hostname !== '127.0.0.1') {
    return hostname;
  }
  return 'localhost';
}

function getBackendURL() {
  const hostname = window.location.hostname;
  const protocol = window.location.protocol;
  
  console.log('[Config] Current location:', window.location.href);
  console.log('[Config] Hostname:', hostname);
  console.log('[Config] Protocol:', protocol);
  
  // Android emulator uses 10.0.2.2 to access host machine
  // Frontend is HTTPS, backend should be HTTPS too
  if (hostname === '10.0.2.2') {
    const backendProtocol = protocol === 'https:' ? 'https' : 'http';
    const backendUrl = `${backendProtocol}://10.0.2.2:3000/api`;
    console.log('[Config] Using Android emulator backend URL:', backendUrl);
    return backendUrl;
  }
  
  // Network IP (real device)
  if (hostname !== 'localhost' && hostname !== '127.0.0.1') {
    const backendProtocol = protocol === 'https:' ? 'https' : 'http';
    const backendUrl = `${backendProtocol}://${hostname}:3000/api`;
    console.log('[Config] Using network backend URL:', backendUrl);
    return backendUrl;
  }
  
  // Localhost
  const localhostProtocol = protocol === 'https:' ? 'https' : 'http';
  const localhostUrl = `${localhostProtocol}://localhost:3000/api`;
  console.log('[Config] Using localhost backend URL:', localhostUrl);
  return localhostUrl;
}

window.API_CONFIG = window.API_CONFIG || {
  baseUrl: getBackendURL(), // Auto-detect based on current location
  apiKey: null, // Optional: Set your API key here or via window.API_KEY
  timeout: 10000 // Request timeout in milliseconds
};

// Allow overriding via window object
if (window.API_BASE_URL) {
  window.API_CONFIG.baseUrl = window.API_BASE_URL;
}

if (window.API_KEY) {
  window.API_CONFIG.apiKey = window.API_KEY;
}

console.log('[Config] Backend URL:', window.API_CONFIG.baseUrl);

