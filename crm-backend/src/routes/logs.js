// src/routes/logs.js — Journal global des actions (ADMIN uniquement)
const router = require('express').Router();
const { asyncHandler } = require('../middleware/errorHandler');
const { verifyToken, requireRole } = require('../middleware/auth');
const { pool } = require('../config/database');

router.use(verifyToken);
router.use(requireRole('ADMIN'));

// Lister le journal — filtres optionnels : ?entity=clients&action=UPDATE&userId=2&limit=100
router.get('/', asyncHandler(async (req, res) => {
  const where = [];
  const params = [];

  if (req.query.entity) { where.push('a.entity_type = ?'); params.push(req.query.entity); }
  if (req.query.action) { where.push('a.action = ?');      params.push(req.query.action); }
  if (req.query.userId) { where.push('a.user_id = ?');     params.push(Number(req.query.userId)); }

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const limit = Math.min(Number(req.query.limit) || 100, 500);

  const [rows] = await pool.query(
    `SELECT a.id, a.entity_type, a.entity_id, a.action, a.ip_address, a.created_at,
            a.user_id,
            CONCAT(u.first_name, ' ', u.last_name) AS user_name,
            r.name AS user_role
     FROM action_logs a
     LEFT JOIN users u ON u.id = a.user_id
     LEFT JOIN roles r ON r.id = u.role_id
     ${whereClause}
     ORDER BY a.created_at DESC
     LIMIT ?`,
    [...params, limit]
  );

  // Référentiels pour les filtres (types d'entités + actions distinctes présentes)
  const [entities] = await pool.query('SELECT DISTINCT entity_type FROM action_logs ORDER BY entity_type');
  const [actions]  = await pool.query('SELECT DISTINCT action FROM action_logs ORDER BY action');

  res.json({
    data: rows,
    filters: {
      entities: entities.map((e) => e.entity_type),
      actions:  actions.map((a) => a.action),
    },
  });
}));

module.exports = router;
