// src/middleware/auditLog.js
// Enregistre automatiquement chaque action dans action_logs
const { pool } = require('../config/database');
const logger   = require('../config/logger');

// Usage : router.post('/', verifyToken, auditLog('CREATE', 'clients'), controller)
function auditLog(action, entityType) {
  return async (req, res, next) => {
    // On intercepte res.json pour récupérer la réponse après coup
    const originalJson = res.json.bind(res);

    res.json = async (body) => {
      // On ne log que les succès (2xx)
      if (res.statusCode >= 200 && res.statusCode < 300) {
        try {
          const entityId = body?.data?.id || req.params?.id || null;
          await pool.query(
            `INSERT INTO action_logs
              (user_id, entity_type, entity_id, action, new_value, ip_address, user_agent)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
              req.user?.id    || null,
              entityType,
              entityId        || null,
              action,
              body?.data      ? JSON.stringify(body.data) : null,
              req.ip,
              req.headers['user-agent'] || null,
            ]
          );
        } catch (err) {
          // Un échec du log ne doit JAMAIS bloquer la réponse
          logger.error('Erreur audit log :', err.message);
        }
      }
      return originalJson(body);
    };

    next();
  };
}

module.exports = { auditLog };
