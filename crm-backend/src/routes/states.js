// src/routes/states.js — Configuration des étapes du pipeline (prospect_states)
const router = require('express').Router();
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { verifyToken, requireRole } = require('../middleware/auth');
const { auditLog } = require('../middleware/auditLog');
const { pool } = require('../config/database');

router.use(verifyToken);

// ── Lecture : tout utilisateur authentifié (Kanban, formulaires…) ──
router.get('/', asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    'SELECT id, name, color, position, is_terminal, is_won FROM prospect_states ORDER BY position, id'
  );
  res.json({ data: rows });
}));

// ── Mutations : ADMIN uniquement ──
router.use(requireRole('ADMIN'));

// Créer une étape (ajoutée en fin de pipeline)
router.post('/', auditLog('CREATE', 'pipeline'), asyncHandler(async (req, res) => {
  const { name, color = '#94A3B8', is_terminal = 0, is_won = 0 } = req.body;
  if (!name || !name.trim()) throw new AppError("Le nom de l'étape est requis", 400);

  const [[{ maxPos }]] = await pool.query('SELECT COALESCE(MAX(position),0) AS maxPos FROM prospect_states');
  const [r] = await pool.query(
    'INSERT INTO prospect_states (name, color, position, is_terminal, is_won) VALUES (?,?,?,?,?)',
    [name.trim(), color, maxPos + 1, is_terminal ? 1 : 0, is_won ? 1 : 0]
  );
  res.status(201).json({ data: { id: r.insertId } });
}));

// Réordonner (tableau d'IDs dans le nouvel ordre) — avant /:id
router.patch('/reorder', auditLog('REORDER', 'pipeline'), asyncHandler(async (req, res) => {
  const { order } = req.body;
  if (!Array.isArray(order) || order.length === 0) throw new AppError('Ordre invalide', 400);
  await Promise.all(order.map((id, i) =>
    pool.query('UPDATE prospect_states SET position=? WHERE id=?', [i + 1, id])
  ));
  res.json({ data: { ok: true } });
}));

// Modifier une étape
router.put('/:id', auditLog('UPDATE', 'pipeline'), asyncHandler(async (req, res) => {
  const { name, color, is_terminal, is_won } = req.body;
  if (!name || !name.trim()) throw new AppError("Le nom de l'étape est requis", 400);

  const [r] = await pool.query(
    'UPDATE prospect_states SET name=?, color=?, is_terminal=?, is_won=? WHERE id=?',
    [name.trim(), color || '#94A3B8', is_terminal ? 1 : 0, is_won ? 1 : 0, req.params.id]
  );
  if (!r.affectedRows) throw new AppError('Étape introuvable', 404);
  res.json({ data: { ok: true } });
}));

// Supprimer une étape (bloqué si utilisée dans l'historique)
router.delete('/:id', auditLog('DELETE', 'pipeline'), asyncHandler(async (req, res) => {
  try {
    const [r] = await pool.query('DELETE FROM prospect_states WHERE id=?', [req.params.id]);
    if (!r.affectedRows) throw new AppError('Étape introuvable', 404);
    res.json({ data: { ok: true } });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2' || err.code === 'ER_ROW_IS_REFERENCED') {
      throw new AppError("Impossible de supprimer : cette étape est utilisée dans l'historique des prospects.", 409);
    }
    throw err;
  }
}));

module.exports = router;
