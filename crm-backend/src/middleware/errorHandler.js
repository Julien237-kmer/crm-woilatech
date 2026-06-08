// src/middleware/errorHandler.js
// Un seul endroit pour gérer toutes les erreurs — pas de try/catch partout
const logger = require('../config/logger');

// Classe d'erreur personnalisée avec code HTTP
class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true; // erreur prévue (vs bug inattendu)
  }
}

// Middleware final Express (4 paramètres obligatoires)
function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;
  const isProduction = process.env.NODE_ENV === 'production';

  // Log de l'erreur
  if (statusCode >= 500) {
    logger.error({
      message: err.message,
      stack:   err.stack,
      url:     req.originalUrl,
      method:  req.method,
      userId:  req.user?.id,
    });
  }

  // Erreur MySQL : clé dupliquée
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ message: 'Cette valeur existe déjà (doublon)' });
  }

  res.status(statusCode).json({
    message: err.isOperational ? err.message : 'Erreur interne du serveur',
    // En développement uniquement, on expose la pile d'erreurs
    ...((!isProduction && !err.isOperational) && { stack: err.stack }),
  });
}

// Wrapper pour éviter les try/catch dans les controllers async
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = { AppError, errorHandler, asyncHandler };
