// src/app.js
require('dotenv').config();

const express     = require('express');
const helmet      = require('helmet');
const cors        = require('cors');
const morgan      = require('morgan');
const compression = require('compression');
const rateLimit   = require('express-rate-limit');
const path        = require('path');

const { testConnection } = require('./config/database');
const logger             = require('./config/logger');
const { errorHandler }   = require('./middleware/errorHandler');

// Routes
const authRoutes        = require('./routes/auth');
const clientRoutes      = require('./routes/clients');
const taskRoutes        = require('./routes/tasks');
const reportingRoutes   = require('./routes/reporting');
const interactionRoutes = require('./routes/interactions');
const userRoutes        = require('./routes/users');
const serviceRoutes = require('./routes/services');
const notificationRoutes = require('./routes/notifications');
const attachmentRoutes = require('./routes/attachments');
const stateRoutes = require('./routes/states');
const logRoutes = require('./routes/logs');
const emailRoutes = require('./routes/emails');

const app = express();

// ── Site vitrine (marketing) ────────────────────────────────
// Servi AVANT helmet pour ne pas casser les scripts Next.js (CSP stricte).
// Accessible à la racine : http://localhost:5000/  →  vitrine/index.html
app.use(express.static(path.join(__dirname, '../../vitrine')));

app.use('/api/services', serviceRoutes);

// 🔐 Trust proxy (important en production)
app.set('trust proxy', 1);

// ── Sécurité ────────────────────────────────────────────────
app.use(helmet());
app.disable('x-powered-by');

app.use(cors({
  origin: [
    process.env.FRONTEND_URL,
    'http://localhost:3000'
  ],
  credentials: true,
}));

// ── Rate Limiter ────────────────────────────────────────────
const isProd = process.env.NODE_ENV === 'production';

// Limite globale API
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: isProd ? 100 : 1000,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/health',
});

// Limite login (anti brute-force)
const authLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: isProd ? 5 : 50,
  message: { message: 'Trop de tentatives, réessaie plus tard' },
  skipSuccessfulRequests: true,
});

// Application des limites
app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);

// ── Parsers & utilitaires ───────────────────────────────────
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Logs ────────────────────────────────────────────────────
app.use(morgan('combined', {
  stream: { write: (msg) => logger.info(msg.trim()) },
}));

// ── Fichiers ────────────────────────────────────────────────
// Les pièces jointes ne sont PAS servies en statique public.
// Elles passent par la route authentifiée GET /api/attachments/:id/download

// ── Routes API ──────────────────────────────────────────────
app.use('/api/auth',         authRoutes);
app.use('/api/clients',      clientRoutes);
app.use('/api/tasks',        taskRoutes);
app.use('/api/reporting',    reportingRoutes);
app.use('/api/interactions', interactionRoutes);
app.use('/api/users',        userRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/attachments',  attachmentRoutes);
app.use('/api/states',       stateRoutes);
app.use('/api/logs',         logRoutes);
app.use('/api/emails',       emailRoutes);

// ── Healthcheck ─────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString()
  });
});

// ── 404 ─────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    message: `Route introuvable : ${req.method} ${req.originalUrl}`,
  });
});

// ── Gestion erreurs globale ─────────────────────────────────
app.use(errorHandler);

// ── Démarrage serveur ───────────────────────────────────────
const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await testConnection();

    app.listen(PORT, () => {
      logger.info(
        `votre serveur demarre bien sur http://localhost:${PORT} [${process.env.NODE_ENV}]`
      );
    });

  } catch (err) {
    logger.error('❌ Erreur au démarrage du serveur:', err);
    process.exit(1);
  }
}

start();

module.exports = app;