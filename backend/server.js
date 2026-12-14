/**
 * CurricuLens Backend - Express server
 * REST API for curriculum vs industry role skill gap analysis.
 */

const path = require('path');
// Load backend/.env before anything reads process.env (e.g. db/mongo.js).
require('dotenv').config({ path: path.join(__dirname, '.env'), quiet: true });

const express = require('express');
const cors = require('cors');
const { connectMongo } = require('./db/mongo');

const curriculumRoutes = require('./routes/curriculum');
const roleRoutes = require('./routes/role');
const analysisRoutes = require('./routes/analysis');
const studentRoutes = require('./routes/student');
const pdfExtractRoutes = require('./routes/pdfExtract');
const evidenceRoutes = require('./routes/evidence');
const suggestionsRoutes = require('./routes/suggestions');

const app = express();
let PORT = parseInt(process.env.PORT, 10) || 3000;

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// API routes
app.use('/api/curriculum', curriculumRoutes);
app.use('/api/role', roleRoutes);
app.use('/api/analysis', analysisRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/pdf', pdfExtractRoutes);
app.use('/api/evidence', evidenceRoutes);
app.use('/api/suggestions', suggestionsRoutes);

// Serve frontend static files from parent /frontend
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// Institution page (root)
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

// Student page
app.get('/student', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'student.html'));
});

async function startServer(port) {
  try {
    await connectMongo();
    console.log('Connected to MongoDB');
  } catch (err) {
    console.error('MongoDB connection failed:', err.message || err);
  }

  const server = app.listen(port, () => {
    console.log(`CurricuLens API running at http://localhost:${port}`);
  });
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.warn(`Port ${port} in use. Trying ${port + 1}...`);
      startServer(port + 1);
    } else {
      throw err;
    }
  });
}

startServer(PORT);
