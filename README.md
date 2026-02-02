# Work Session Logger

A Progressive Web App (PWA) for tracking work sessions with temporal, spatial, and visual context. Built with vanilla JavaScript, HTML5, and CSS3 - no frameworks required.

## Features

- **Offline-First**: Works completely offline using Service Workers and IndexedDB
- **Geolocation**: Automatically captures location when starting a session
- **Photo Capture**: Capture working environment photos (camera or file upload)
- **Real-time Timer**: Live session duration tracking
- **Session History**: Complete history of all work sessions
- **Backend Sync**: Automatic synchronization with backend server when online
- **PWA Support**: Installable as a native app on mobile and desktop

## Technology Stack

- **Frontend**: Vanilla JavaScript (ES6+), HTML5, CSS3
- **Backend**: Node.js with Express.js
- **Storage**: IndexedDB (with localStorage fallback)
- **Offline**: Service Worker with Cache API
- **APIs**: Geolocation API, Camera API, File API

## Project Structure

```
work-logger-pwa/
├── index.html          # Main HTML file
├── manifest.json       # PWA manifest
├── sw.js              # Service Worker
├── css/
│   └── styles.css     # All styles
├── js/
│   ├── app.js         # Main application logic
│   ├── storage.js     # IndexedDB/localStorage management
│   ├── geolocation.js # Geolocation API handling
│   ├── camera.js      # Camera/photo handling
│   ├── config.js      # API configuration
│   └── sync.js        # Backend synchronization
├── backend/
│   ├── server.js      # Express.js backend server
│   └── sessions.json  # Session data storage
└── icons/             # PWA icons (various sizes)
```

## Quick Start

### Prerequisites

- Node.js (v14 or higher)
- Python 3 (for HTTPS server)
- Modern web browser (Chrome, Firefox, Safari, Edge)

### Installation

1. **Clone or download the project**

2. **Install backend dependencies:**
   ```bash
   cd backend
   npm install
   ```

3. **Generate SSL certificates (for HTTPS):**
   ```bash
   # Install mkcert (if not already installed)
   brew install mkcert  # macOS
   # or
   choco install mkcert  # Windows
   
   # Create local CA
   mkcert -install
   
   # Generate certificates
   cd ..
   mkcert localhost 127.0.0.1 ::1
   ```

### Running the Application

1. **Start the backend server:**
   ```bash
   cd backend
   npm start
   ```
   Backend will run on `https://localhost:3000` (or HTTP if certificates not found)

2. **Start the frontend server (new terminal):**
   ```bash
   npm start
   ```
   Frontend will run on `https://localhost:8443`

3. **Open in browser:**
   - Navigate to `https://localhost:8443`
   - Accept the SSL certificate warning (it's self-signed for local development)

## Usage

### Starting a Session

1. Click "Start New Session" button
2. Session starts immediately with timer running
3. Location is captured in the background
4. View active session details and timer

### Ending a Session

1. Click "End Session" button
2. Enter a description of your work (required)
3. Optionally capture a photo of your working environment
4. Click "Save Session"

### Viewing History

1. Navigate to "History" tab
2. View all past sessions with details
3. Click on any session to view full details
4. Check sync status (Synced or Pending)

## Development

### File Structure

- `js/app.js`: Main application logic, UI management, session handling
- `js/storage.js`: IndexedDB and localStorage operations
- `js/geolocation.js`: Geolocation API wrapper
- `js/camera.js`: Camera and photo handling
- `js/sync.js`: Backend API synchronization
- `js/config.js`: API endpoint configuration
- `sw.js`: Service Worker for offline functionality

### Backend API

The backend provides RESTful API endpoints:

- `GET /api/health` - Health check
- `POST /api/sessions` - Create/update session
- `GET /api/sessions` - Get all sessions
- `GET /api/sessions/:id` - Get session by ID
- `DELETE /api/sessions/:id` - Delete session

See `backend/README.md` for detailed API documentation.

## Browser Compatibility

- Chrome/Edge (Desktop & Mobile)
- Firefox (Desktop & Mobile)
- Safari (Desktop & Mobile) - iOS 11.3+
- Opera (Desktop & Mobile)

## Requirements

- HTTPS required for geolocation on non-localhost origins
- Modern browser with Service Worker support
- Geolocation permission (requested on first session start)
- Camera permission (optional, for photo capture)

## Documentation

- `README.md` - This file (overview and quick start)
- `INSTALLATION.md` - Detailed installation instructions
- `TEST.md` - Testing guide
- `backend/README.md` - Backend API documentation

## Author

**Emre Cakan**  
Student ID: 47828

## License

MIT License
