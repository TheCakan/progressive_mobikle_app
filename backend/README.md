# Backend API

Express.js backend server for Work Session Logger PWA.

## Installation

```bash
npm install
```

## Start Server

```bash
npm start
```

Server runs on:
- **HTTPS**: `https://localhost:3000` (if SSL certificates exist)
- **HTTP**: `http://localhost:3000` (fallback)

## API Endpoints

### Health Check
- **GET** `/api/health`
- Returns: `{ status: "ok", message: "Work Logger API is running" }`

### Create/Update Session
- **POST** `/api/sessions`
- Body: Session object
  ```json
  {
    "id": "string",
    "startTime": "ISO string",
    "endTime": "ISO string",
    "description": "string",
    "location": { "latitude": number, "longitude": number },
    "photo": "base64 string",
    "synced": boolean
  }
  ```
- Returns: `{ success: true, id: "...", message: "..." }`

### Get All Sessions
- **GET** `/api/sessions`
- Query params (optional): `?limit=50&offset=0`
- Returns: `{ success: true, data: [...], total: number }`

### Get Session by ID
- **GET** `/api/sessions/:id`
- Returns: `{ success: true, data: {...} }`

### Delete Session
- **DELETE** `/api/sessions/:id`
- Returns: `{ success: true, message: "..." }`

## Data Storage

Sessions are stored in `sessions.json` file in the backend directory.

## Configuration

The frontend automatically detects the backend URL based on the current hostname.

To manually configure, edit `js/config.js`:
```javascript
window.API_CONFIG = {
  baseUrl: 'https://your-api.com/api',
  timeout: 10000
};
```

## CORS

CORS is enabled for all origins in development. For production, configure it properly to restrict allowed origins.
