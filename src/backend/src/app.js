const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const connectDB = require('./config/database'); // DB connection
const authRoutes = require('./routes/auth'); // correct file name
const lookRoutes = require('./routes/looks');
const adminRoutes = require('./routes/admin');

const app = express();

// ----------------- DATABASE CONNECTION -----------------
// Try to connect to MongoDB, but don't crash the app in local dev if it's not running
connectDB()
  .then(() => console.log('✅ Database connected'))
  .catch((err) => {
    console.warn('⚠️ MongoDB not available. Continuing with temp in-memory storage.');
  });

// ----------------- SECURITY MIDDLEWARE -----------------
app.use(helmet());

// ----------------- CORS CONFIG -----------------
const allowedOrigins = [
  process.env.FRONTEND_URL,
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3001'
].filter(Boolean);

app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true); // allow tools/curl and same-origin
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 204
}));

// Preflight (explicit)
app.options('*', cors({
  origin: allowedOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 204
}));

// ----------------- LOGGING & BODY PARSING -----------------
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ----------------- ROUTES -----------------
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    service: 'hairstyle-backend'
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/looks', lookRoutes);
app.use('/api/admin', adminRoutes);

app.get('/api/test', (req, res) => {
  res.json({
    message: 'Backend is working! 🚀',
    timestamp: new Date().toISOString()
  });
});

// ----------------- 404 HANDLER -----------------
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  });
});

module.exports = app;
