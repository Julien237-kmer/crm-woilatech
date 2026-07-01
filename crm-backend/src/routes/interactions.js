// src/routes/interactions.js
const router = require('express').Router();
const { asyncHandler } = require('../middleware/errorHandler');
const { verifyToken }  = require('../middleware/auth');
const { auditLog }     = require('../middleware/auditLog');
const { pool }         = require('../config/database');
const { AppError }     = require('../middleware/errorHandler');
const { body, validationResult } = require('express-validator');

router.use(verifyToken);

// ── Lister TOUTES les interactions (page globale « Interactions ») ──
// Scoping par rôle : un COMMERCIAL ne voit que celles de SES clients.
// Filtres optionnels : ?type=APPEL&clientId=12&limit=100
router.get('/', asyncHandler(async (req, res) => {
  const where = [];
  const params = [];

  if (req.user.role === 'COMMERCIAL') {
    where.push('c.assigned_to = ?');
    params.push(req.user.id);
  }
  if (req.query.type) {
    where.push('i.type = ?');
    params.push(req.query.type);
  }
  if (req.query.clientId) {
    where.push('i.client_id = ?');
    params.push(Number(req.query.clientId));
  }

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const limit = Math.min(Number(req.query.limit) || 100, 300);

  const [rows] = await pool.query(
    `SELECT i.id, i.client_id, i.type, i.direction, i.subject, i.content,
            i.duration_minutes, i.follow_up_required, i.occurred_at,
            CONCAT(c.first_name, ' ', c.last_name) AS client_name,
            c.company AS client_company,
            CONCAT(u.first_name, ' ', u.last_name) AS done_by
     FROM interactions i
     JOIN clients c ON c.id = i.client_id
     JOIN users   u ON u.id = i.user_id
     ${whereClause}
     ORDER BY i.occurred_at DESC
     LIMIT ?`,
    [...params, limit]
  );
  res.json({ data: rows });
}));

// Créer une interaction
router.post('/',
  [
    body('clientId').isInt({ min: 1 }).withMessage('Client requis'),
    body('type').isIn(['APPEL','EMAIL','REUNION','NOTE','AUTRE']).withMessage('Type invalide'),
    body('content').trim().notEmpty().withMessage('Contenu requis'),
  ],
  auditLog('CREATE', 'interactions'),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Données invalides', errors: errors.array() });
    }

    const { clientId, type, direction, subject, content, durationMinutes, followUpRequired } = req.body;

    const [result] = await pool.query(
      `INSERT INTO interactions
        (client_id, user_id, type, direction, subject, content, duration_minutes, follow_up_required)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [clientId, req.user.id, type, direction || 'SORTANT', subject || null,
       content, durationMinutes || null, followUpRequired ? 1 : 0]
    );

    // Si suivi requis → créer automatiquement une tâche
    if (followUpRequired) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const dueDate = tomorrow.toISOString().split('T')[0];

      await pool.query(
        `INSERT INTO tasks (client_id, assigned_to, created_by, title, priority, status, due_date)
         VALUES (?, ?, ?, ?, 'HAUTE', 'EN_ATTENTE', ?)`,
        [clientId, req.user.id, req.user.id, `Suivi suite à ${type.toLowerCase()} — ${subject || ''}`, dueDate]
      );
    }

    res.status(201).json({ message: 'Interaction enregistrée', data: { id: result.insertId } });
  })
);

// Lister les interactions d'un client
router.get('/client/:clientId', asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT i.*, CONCAT(u.first_name, ' ', u.last_name) AS done_by
     FROM interactions i JOIN users u ON u.id = i.user_id
     WHERE i.client_id = ?
     ORDER BY i.occurred_at DESC`,
    [req.params.clientId]
  );
  res.json({ data: rows });
}));

module.exports = router;
