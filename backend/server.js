// Simple Express backend for Work Logger PWA
// Author: Emre Cakan (Student ID: 47828)
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const https = require('https');

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0'; // Listen on all interfaces for mobile access
const DATA_FILE = path.join(__dirname, 'sessions.json');

// SSL certificates (from parent directory)
const CERT_FILE = path.join(__dirname, '..', 'localhost+3.pem');
const KEY_FILE = path.join(__dirname, '..', 'localhost+3-key.pem');
// Enable HTTPS if certificates exist (required for geolocation on Android)
const USE_HTTPS = fs.existsSync(CERT_FILE) && fs.existsSync(KEY_FILE);

// Middleware
app.use(cors({
  origin: true, // Allow all origins for development
  credentials: true
}));
app.use(express.json({ limit: '10mb' })); // Support large base64 images

// Initialize data file if it doesn't exist
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify([]));
}

// Helper function to read sessions
function readSessions() {
  try {
    const data = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading sessions:', error);
    return [];
  }
}

// Helper function to write sessions
function writeSessions(sessions) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(sessions, null, 2));
    return true;
  } catch (error) {
    console.error('Error writing sessions:', error);
    return false;
  }
}

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Work Logger API is running' });
});

// Create a new session
app.post('/api/sessions', (req, res) => {
  try {
    const session = req.body;

    // Basic validation
    if (!session.id || !session.startTime) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        message: 'Missing required fields: id and startTime'
      });
    }

    const sessions = readSessions();
    
    // Check if session already exists
    const existingIndex = sessions.findIndex(s => s.id === session.id);
    
    if (existingIndex >= 0) {
      // Update existing session
      sessions[existingIndex] = { ...sessions[existingIndex], ...session };
    } else {
      // Add new session
      sessions.push(session);
    }

    if (writeSessions(sessions)) {
      res.status(201).json({
        success: true,
        id: session.id,
        message: 'Session saved successfully'
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Server error',
        message: 'Failed to save session'
      });
    }
  } catch (error) {
    console.error('Error creating session:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      message: error.message
    });
  }
});

// Get all sessions
app.get('/api/sessions', (req, res) => {
  try {
    const sessions = readSessions();
    const limit = parseInt(req.query.limit) || 100;
    const offset = parseInt(req.query.offset) || 0;

    const paginatedSessions = sessions.slice(offset, offset + limit);

    res.json({
      success: true,
      data: paginatedSessions,
      total: sessions.length,
      limit,
      offset
    });
  } catch (error) {
    console.error('Error getting sessions:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      message: error.message
    });
  }
});

// Get session by ID
app.get('/api/sessions/:id', (req, res) => {
  try {
    const sessions = readSessions();
    const session = sessions.find(s => s.id === req.params.id);

    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'Not found',
        message: 'Session not found'
      });
    }

    res.json({
      success: true,
      data: session
    });
  } catch (error) {
    console.error('Error getting session:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      message: error.message
    });
  }
});

// Delete session by ID
app.delete('/api/sessions/:id', (req, res) => {
  try {
    const sessions = readSessions();
    const filteredSessions = sessions.filter(s => s.id !== req.params.id);

    if (sessions.length === filteredSessions.length) {
      return res.status(404).json({
        success: false,
        error: 'Not found',
        message: 'Session not found'
      });
    }

    if (writeSessions(filteredSessions)) {
      res.json({
        success: true,
        message: 'Session deleted successfully'
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Server error',
        message: 'Failed to delete session'
      });
    }
  } catch (error) {
    console.error('Error deleting session:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      message: error.message
    });
  }
});

// Start server
if (USE_HTTPS) {
  // HTTPS server
  const options = {
    cert: fs.readFileSync(CERT_FILE),
    key: fs.readFileSync(KEY_FILE)
  };
  
  https.createServer(options, app).listen(PORT, HOST, () => {
    console.log(`[API] HTTPS Server running on https://${HOST}:${PORT}`);
    console.log(`[API] Local access: https://localhost:${PORT}`);
    console.log(`[API] Network access: https://YOUR_IP:${PORT}`);
    console.log(`[API] Health check: https://localhost:${PORT}/api/health`);
    console.log(`[API] Sessions endpoint: https://localhost:${PORT}/api/sessions`);
    console.log(`[API] CORS enabled for all origins`);
  });
} else {
  // HTTP server (fallback)
  app.listen(PORT, HOST, () => {
    console.log(`[API] HTTP Server running on http://${HOST}:${PORT}`);
    console.log(`[API] Local access: http://localhost:${PORT}`);
    console.log(`[API] Network access: http://YOUR_IP:${PORT}`);
    console.log(`[API] Health check: http://localhost:${PORT}/api/health`);
    console.log(`[API] Sessions endpoint: http://localhost:${PORT}/api/sessions`);
    console.log(`[API] CORS enabled for all origins`);
    console.log(`[API] To enable HTTPS, create SSL certificates in parent directory:`);
    console.log(`[API]   mkcert localhost 127.0.0.1 ::1 YOUR_IP`);
  });
}

