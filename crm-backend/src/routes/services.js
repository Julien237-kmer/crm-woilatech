// src/routes/services.js
// Routes pour les services WoilaTech
const router = require('express').Router();
const { pool }         = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');
const { verifyToken }  = require('../middleware/auth');

// router.use(verifyToken);

// Lister tous les services actifs
router.get('/', asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    'SELECT id, name, category, position FROM woilatech_services WHERE is_active = 1 ORDER BY position'
  );
  res.json({ data: rows });
}));

// Obtenir les services d'un client
router.get('/client/:clientId', asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT ws.id, ws.name, ws.category, cs.notes
     FROM client_services cs
     JOIN woilatech_services ws ON ws.id = cs.service_id
     WHERE cs.client_id = ?
     ORDER BY ws.position`,
    [req.params.clientId]
  );
  res.json({ data: rows });
}));

// Mettre à jour les services d'un client
// Body : { serviceIds: [1, 3, 5] }
router.put('/client/:clientId', asyncHandler(async (req, res) => {
  const { clientId } = req.params;
  const { serviceIds = [] } = req.body;

  // Supprimer les anciens liens
  await pool.query('DELETE FROM client_services WHERE client_id = ?', [clientId]);

  // Insérer les nouveaux
  if (serviceIds.length > 0) {
    const values = serviceIds.map(sid => [clientId, sid]);
    await pool.query(
      'INSERT INTO client_services (client_id, service_id) VALUES ?',
      [values]
    );
  }

  // Retourner les services mis à jour
  const [rows] = await pool.query(
    `SELECT ws.id, ws.name, ws.category
     FROM client_services cs
     JOIN woilatech_services ws ON ws.id = cs.service_id
     WHERE cs.client_id = ?
     ORDER BY ws.position`,
    [clientId]
  );

  res.json({ message: 'Services mis à jour', data: rows });
}));

module.exports = router;

// ── À AJOUTER dans src/app.js ────────────────────────────────
// const serviceRoutes = require('./routes/services');
// app.use('/api/services', serviceRoutes);
// ─────────────────────────────────────────────────────────────
