// src/validators/index.js
// Toutes les règles de validation — réutilisables dans les routes
const { body, param, query } = require('express-validator');

const authValidators = {
  login: [
    body('email').isEmail().normalizeEmail().withMessage('Email invalide'),
    body('password').notEmpty().withMessage('Mot de passe requis'),
  ],
  changePassword: [
    body('currentPassword').notEmpty().withMessage('Mot de passe actuel requis'),
    body('newPassword')
      .isLength({ min: 8 }).withMessage('Minimum 8 caractères')
      .matches(/\d/).withMessage('Doit contenir au moins un chiffre'),
  ],
};

const clientValidators = {
  create: [
    body('firstName').trim().notEmpty().withMessage('Prénom requis'),
    body('lastName').trim().notEmpty().withMessage('Nom requis'),
    body('email').optional().isEmail().normalizeEmail().withMessage('Email invalide'),
    body('clientType')
      .optional()
      .isIn(['PROSPECT','ACTIF','INACTIF'])
      .withMessage('Type invalide'),
    body('estimatedValue')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Valeur estimée invalide'),
    body('probability')
      .optional()
      .isInt({ min: 0, max: 100 })
      .withMessage('Probabilité entre 0 et 100'),
  ],
  update: [
    param('id').isInt({ min: 1 }).withMessage('ID invalide'),
    body('email').optional().isEmail().normalizeEmail(),
    body('estimatedValue').optional().isFloat({ min: 0 }),
    body('probability').optional().isInt({ min: 0, max: 100 }),
  ],
};

const taskValidators = {
  create: [
    body('title').trim().notEmpty().withMessage('Titre requis'),
    body('dueDate').isDate().withMessage('Date d\'échéance invalide'),
    body('priority')
      .optional()
      .isIn(['HAUTE','NORMALE','BASSE'])
      .withMessage('Priorité invalide'),
    body('assignedTo')
      .optional()
      .isInt({ min: 1 })
      .withMessage('ID utilisateur invalide'),
  ],
  update: [
    param('id').isInt({ min: 1 }).withMessage('ID invalide'),
    body('status')
      .optional()
      .isIn(['EN_ATTENTE','EN_COURS','TERMINEE','ANNULEE'])
      .withMessage('Statut invalide'),
  ],
};

module.exports = { authValidators, clientValidators, taskValidators };
