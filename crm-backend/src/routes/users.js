// src/routes/users.js
// Toutes les routes ADMIN only — vérification stricte du rôle
const router = require('express').Router();
const ctrl   = require('../controllers/userController');
const { verifyToken, requireRole } = require('../middleware/auth');
const { auditLog }                 = require('../middleware/auditLog');
const { body, param }              = require('express-validator');

// Toutes les routes nécessitent d'être connecté ET d'être ADMIN
router.use(verifyToken);
router.use(requireRole('ADMIN'));

// ── Référentiels (lecture seule) ──────────────────────────────
router.get('/roles',        ctrl.getRoles);
router.get('/departments',  ctrl.getDepartments);

// ── Stats globales ────────────────────────────────────────────
router.get('/stats',        ctrl.getStats);

// ── CRUD utilisateurs ─────────────────────────────────────────
router.get('/',             ctrl.getAll);
router.get('/:id',          ctrl.getById);
router.get('/:id/logs',     ctrl.getLogs);

router.post('/',
  [
    body('firstName').trim().notEmpty().withMessage('Prénom requis'),
    body('lastName').trim().notEmpty().withMessage('Nom requis'),
    body('email').isEmail().normalizeEmail().withMessage('Email invalide'),
    body('roleId').isInt({ min: 1 }).withMessage('Rôle requis'),
    body('password').isLength({ min: 8 }).withMessage('Mot de passe : 8 caractères minimum'),
  ],
  auditLog('CREATE', 'users'),
  ctrl.create
);

router.put('/:id',
  [
    param('id').isInt({ min: 1 }),
    body('email').optional().isEmail().normalizeEmail(),
  ],
  auditLog('UPDATE', 'users'),
  ctrl.update
);

// ── Actions spéciales ─────────────────────────────────────────
router.patch('/:id/toggle-active',
  auditLog('TOGGLE_ACTIVE', 'users'),
  ctrl.toggleActive
);

router.patch('/:id/reset-password',
  [body('newPassword').isLength({ min: 8 }).withMessage('8 caractères minimum')],
  auditLog('RESET_PASSWORD', 'users'),
  ctrl.resetPassword
);

router.delete('/:id',
  auditLog('DELETE', 'users'),
  ctrl.remove
);

module.exports = router;

// ─────────────────────────────────────────────────────────────
// À AJOUTER dans src/app.js :
//
//   const userRoutes = require('./routes/users');
//   app.use('/api/users', userRoutes);
// ─────────────────────────────────────────────────────────────
