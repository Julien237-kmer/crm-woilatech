// src/config/logger.js
// Tous les logs passent ici — jamais de console.log en production
const winston = require('winston');

const fmt = winston.format;

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: fmt.combine(
    fmt.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    fmt.errors({ stack: true }),
    fmt.json()
  ),
  transports: [
    // Fichier erreurs uniquement
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    // Tous les logs
    new winston.transports.File({ filename: 'logs/combined.log' }),
  ],
});

// En développement, on affiche aussi dans le terminal
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: fmt.combine(fmt.colorize(), fmt.simple()),
  }));
}

module.exports = logger;
