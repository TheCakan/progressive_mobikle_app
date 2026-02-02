// Geolocation Module - Handles location capture using the Geolocation API

// Check and request geolocation permission
async function requestGeolocationPermission() {
  if (!navigator.geolocation) {
    return { granted: false, error: 'Geolocation is not supported by this browser' };
  }

  // Try to use Permissions API if available (modern browsers)
  if (navigator.permissions && navigator.permissions.query) {
    try {
      const permissionStatus = await navigator.permissions.query({ name: 'geolocation' });
      
      if (permissionStatus.state === 'granted') {
        return { granted: true };
      }
      
      if (permissionStatus.state === 'denied') {
        return { granted: false, error: 'Location permission denied. Please enable it in browser settings.' };
      }
      
      // If prompt, we'll request it by calling getCurrentPosition
      // The browser will show the permission prompt
    } catch (e) {
      // Permissions API might not support 'geolocation' name in some browsers
      // Fall through to direct geolocation call
      console.warn('Permissions API query failed, using direct geolocation call:', e);
    }
  }

  // If Permissions API is not available or returned 'prompt',
  // we'll request permission by calling getCurrentPosition
  // This will trigger the browser's permission prompt
  return { granted: true, needsPrompt: true };
}

// Get current location
async function getCurrentLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by this browser'));
      return;
    }

    // Directly call getCurrentPosition - it will trigger permission prompt if needed
    // Don't check permission first, let the browser handle it
    const options = {
      enableHighAccuracy: false, // Faster, less accurate (good enough for logging)
      timeout: 10000, // Reduced timeout - 10 seconds max
      maximumAge: 60000 // Accept cached location up to 1 minute old
    };

    console.log('[Geolocation] Calling getCurrentPosition...');
    console.log('[Geolocation] Navigator.geolocation available:', !!navigator.geolocation);
    console.log('[Geolocation] Options:', options);
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        console.log('[Geolocation] Position obtained:', position.coords.latitude, position.coords.longitude);
        const location = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp
        };
        resolve(location);
      },
      (error) => {
        console.error('[Geolocation] Error:', error);
        console.error('[Geolocation] Error code:', error.code);
        console.error('[Geolocation] Error message:', error.message);
        console.error('[Geolocation] Error details:', {
          code: error.code,
          message: error.message,
          PERMISSION_DENIED: error.PERMISSION_DENIED,
          POSITION_UNAVAILABLE: error.POSITION_UNAVAILABLE,
          TIMEOUT: error.TIMEOUT
        });
        
        let errorMessage = 'Location unavailable';
        let helpMessage = '';
        
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Location permission denied.';
            helpMessage = 'Please enable location permission in browser settings: Site settings > Location > Allow';
            console.error('[Geolocation] PERMISSION_DENIED - Location permission required');
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Location information unavailable.';
            helpMessage = 'Location services may be disabled. Please enable location services in device settings.';
            console.error('[Geolocation] POSITION_UNAVAILABLE - Location services may be disabled');
            break;
          case error.TIMEOUT:
            errorMessage = 'Location request timed out.';
            helpMessage = 'Location services may be slow or disabled. Please check device location settings.';
            console.error('[Geolocation] TIMEOUT - Location services timeout');
            break;
          default:
            errorMessage = error.message || 'Unknown location error';
        }
        
        console.error('[Geolocation] Solution:', helpMessage);
        
        // Return a default location object with error info
        resolve({
          latitude: null,
          longitude: null,
          error: errorMessage,
          helpMessage: helpMessage,
          errorCode: error.code
        });
      },
      options
    );
  });
}

// Format location for display
function formatLocation(location) {
  if (!location || (location.latitude === null && location.longitude === null)) {
    return 'Location unavailable';
  }

  if (location.error) {
    return `Location error: ${location.error}`;
  }

  // Round to 4 decimal places (approximately 11 meters precision)
  const lat = location.latitude.toFixed(4);
  const lng = location.longitude.toFixed(4);
  
  return `${lat}, ${lng}`;
}

// Get location as a readable address (using reverse geocoding if available)
// Note: This would typically require a geocoding service, but for this PWA
// we'll just return the coordinates formatted nicely
function getLocationString(location) {
  return formatLocation(location);
}

