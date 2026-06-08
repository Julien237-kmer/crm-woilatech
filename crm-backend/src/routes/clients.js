// src/routes/clients.js
const router = require('express').Router();
const ctrl   = require('../controllers/clientController');
const { verifyToken, requireRole } = require('../middleware/auth');
const { auditLog }                 = require('../middleware/auditLog');
const { clientValidators }         = require('../validators');

// Toutes les routes nécessitent d'être connecté
router.use(verifyToken);

router.get('/',                                                          ctrl.getAll);
router.get('/:id',                                                       ctrl.getById);
router.get('/:id/timeline',                                              ctrl.getTimeline);

router.post('/',
  clientValidators.create,
  auditLog('CREATE', 'clients'),
  ctrl.create
);

router.put('/:id',
  clientValidators.update,
  auditLog('UPDATE', 'clients'),
  ctrl.update
);

// Seuls ADMIN et MANAGER peuvent supprimer
router.delete('/:id',
  requireRole('ADMIN', 'MANAGER'),
  auditLog('DELETE', 'clients'),
  ctrl.remove
);

module.exports = router;
