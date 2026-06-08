// src/controllers/authController.js
const { validationResult } = require('express-validator');
const authService = require('../services/authService');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

const login = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: 'Données invalides', errors: errors.array() });
  }
  const { email, password } = req.body;
  const result = await authService.login(email, password);
  res.json({ message: 'Connexion réussie', data: result });
});

const getProfile = asyncHandler(async (req, res) => {
  const profile = await authService.getProfile(req.user.id);
  res.json({ data: profile });
});

const changePassword = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: 'Données invalides', errors: errors.array() });
  }
  const { currentPassword, newPassword } = req.body;
  await authService.changePassword(req.user.id, currentPassword, newPassword);
  res.json({ message: 'Mot de passe modifié avec succès' });
});

module.exports = { login, getProfile, changePassword };
