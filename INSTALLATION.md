# Installation Guide

Complete step-by-step guide to set up and run the Work Session Logger application.

## Prerequisites

Before starting, ensure you have the following installed:

- **Node.js** (v14 or higher)
  - Download from: https://nodejs.org/
  - Verify installation: `node --version`

- **Python 3** (for HTTPS server)
  - Usually pre-installed on macOS/Linux
  - Verify installation: `python3 --version`

- **mkcert** (for SSL certificates)
  - macOS: `brew install mkcert`
  - Windows: `choco install mkcert`
  - Linux: See https://github.com/FiloSottile/mkcert

## Step 1: Install Backend Dependencies

```bash
cd backend
npm install
```

This will install:
- express
- cors
- Other required dependencies

## Step 2: Generate SSL Certificates

SSL certificates are required for HTTPS, which is necessary for geolocation on mobile devices.

```bash
# Navigate to project root
cd ..

# Install local CA (requires sudo password)
mkcert -install

# Generate certificates
mkcert localhost 127.0.0.1 ::1
```

This creates two files:
- `localhost+3.pem` (certificate)
- `localhost+3-key.pem` (private key)

**Note**: If you're testing on a mobile device, also include your local IP:
```bash
# Find your local IP first
ifconfig | grep "inet " | grep -v 127.0.0.1

# Then generate certificate with IP
mkcert localhost 127.0.0.1 ::1 YOUR_LOCAL_IP
```

## Step 3: Start the Backend Server

```bash
cd backend
npm start
```

You should see:
```
[API] ✅ HTTPS Server running on https://0.0.0.0:3000
```

Or if certificates are not found:
```
[API] ⚠️  HTTP Server running on http://0.0.0.0:3000
```

**Keep this terminal open.**

## Step 4: Start the Frontend Server

Open a **new terminal** and run:

```bash
npm start
```

You should see:
```
🚀 HTTPS Server started!
📍 Local:   https://localhost:8443
📍 Network: https://YOUR_IP:8443
```

**Keep this terminal open as well.**

## Step 5: Access the Application

### Desktop (Local)

1. Open your web browser (Chrome, Firefox, Safari, or Edge)
2. Navigate to: `https://localhost:8443`
3. You may see a security warning (self-signed certificate)
   - Chrome: Click "Advanced" → "Proceed to localhost (unsafe)"
   - Safari: Click "Show Details" → "visit this website"
   - Firefox: Click "Advanced" → "Accept the Risk and Continue"

### Mobile Device (Same Network)

1. Find your computer's local IP address:
   ```bash
   ifconfig | grep "inet " | grep -v 127.0.0.1
   ```
   Example: `172.20.10.12`

2. On your mobile device, open a browser
3. Navigate to: `https://YOUR_IP:8443`
   Example: `https://172.20.10.12:8443`
4. Accept the security warning
5. Optionally: Add to Home Screen for PWA experience

### Android Emulator

1. Start Android Emulator
2. Open Chrome browser
3. Navigate to: `https://10.0.2.2:8443`
   - `10.0.2.2` is the special IP that maps to host machine's localhost
4. Accept the security warning

## Verification

To verify everything is working:

1. **Backend health check:**
   ```bash
   curl http://localhost:3000/api/health
   ```
   Should return: `{"status":"ok","message":"Work Logger API is running"}`

2. **Frontend accessible:**
   - Open `https://localhost:8443` in browser
   - Should see the Work Session Logger interface

3. **Test a session:**
   - Click "Start New Session"
   - Allow location permission when prompted
   - Timer should start immediately
   - Location should be captured within 10-20 seconds

## Troubleshooting

### Backend won't start

**Port 3000 already in use:**
```bash
# Find process using port 3000
lsof -ti:3000

# Kill the process
kill -9 $(lsof -ti:3000)

# Try starting again
cd backend && npm start
```

### Frontend certificate error

**Certificates not found:**
- Ensure you've run `mkcert localhost 127.0.0.1 ::1`
- Check that `localhost+3.pem` and `localhost+3-key.pem` exist in project root

### Location not working

**"Only secure origins are allowed" error:**
- Ensure you're using HTTPS (not HTTP)
- Check that SSL certificates are properly generated
- On mobile: Make sure you're using the HTTPS URL

**Location permission denied:**
- Check browser settings: Site settings → Location → Allow
- On Android emulator: Settings → Location → Enable

### Sync not working

**Backend not reachable:**
- Verify backend is running: `curl http://localhost:3000/api/health`
- Check console for backend URL configuration
- Ensure backend is listening on `0.0.0.0` (not just localhost)

## Next Steps

Once installation is complete, see:
- `README.md` for feature overview
- `TEST.md` for testing instructions
- `backend/README.md` for API documentation

## Production Deployment

For production deployment:

1. Use a proper SSL certificate (not self-signed)
2. Configure CORS properly in backend
3. Set up proper authentication
4. Use a production database instead of JSON file
5. Configure environment variables for API endpoints

