// src/routes/notifications.js
// Notifications in-app de l'utilisateur connecté
const router = require('express').Router();
const { pool }         = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');
const { verifyToken }  = require('../middleware/auth');

router.use(verifyToken);

// Lister les notifications de l'utilisateur (les plus récentes d'abord)
router.get('/', asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 50);
  const [rows] = await pool.query(
    `SELECT id, task_id, type, title, message, is_read, created_at
     FROM notifications
     WHERE user_id = ?
     ORDER BY created_at DESC
     LIMIT ?`,
    [req.user.id, limit]
  );
  const [[{ unread }]] = await pool.query(
    'SELECT COUNT(*) AS unread FROM notifications WHERE user_id = ? AND is_read = 0',
    [req.user.id]
  );
  res.json({ data: rows, unread });
}));

// Compteur de non-lus (léger, pour le polling)
router.get('/unread-count', asyncHandler(async (req, res) => {
  const [[{ unread }]] = await pool.query(
    'SELECT COUNT(*) AS unread FROM notifications WHERE user_id = ? AND is_read = 0',
    [req.user.id]
  );
  res.json({ unread });
}));

// Marquer une notification comme lue
router.patch('/:id/read', asyncHandler(async (req, res) => {
  await pool.query(
    'UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?',
    [req.params.id, req.user.id]
  );
  res.json({ message: 'Notification marquée comme lue' });
}));

// Marquer toutes comme lues
router.patch('/read-all', asyncHandler(async (req, res) => {
  await pool.query(
    'UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0',
    [req.user.id]
  );
  res.json({ message: 'Toutes les notifications sont lues' });
}));

module.exports = router;
