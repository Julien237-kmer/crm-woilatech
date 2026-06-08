// src/controllers/userController.js
const { validationResult } = require('express-validator');
const userService = require('../services/userService');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

const getAll = asyncHandler(async (req, res) => {
  const result = await userService.getAll(req.query);
  res.json(result);
});

const getById = asyncHandler(async (req, res) => {
  const user = await userService.getById(req.params.id);
  res.json({ data: user });
});

const getStats = asyncHandler(async (req, res) => {
  const stats = await userService.getStats();
  res.json({ data: stats });
});

const getRoles = asyncHandler(async (req, res) => {
  const roles = await userService.getRoles();
  res.json({ data: roles });
});

const getDepartments = asyncHandler(async (req, res) => {
  const depts = await userService.getDepartments();
  res.json({ data: depts });
});

const getLogs = asyncHandler(async (req, res) => {
  const result = await userService.getLogs(req.params.id, req.query);
  res.json(result);
});

const create = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: 'Données invalides', errors: errors.array() });
  }
  const user = await userService.create(req.body);
  res.status(201).json({ message: 'Utilisateur créé', data: user });
});

const update = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: 'Données invalides', errors: errors.array() });
  }
  const user = await userService.update(req.params.id, req.body);
  res.json({ message: 'Utilisateur mis à jour', data: user });
});

const toggleActive = asyncHandler(async (req, res) => {
  const result = await userService.toggleActive(req.params.id, req.user.id);
  res.json({
    message: result.is_active ? 'Compte activé' : 'Compte désactivé',
    data: result,
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const { newPassword } = req.body;
  if (!newPassword) throw new AppError('Nouveau mot de passe requis', 400);
  await userService.resetPassword(req.params.id, newPassword);
  res.json({ message: 'Mot de passe réinitialisé avec succès' });
});

const remove = asyncHandler(async (req, res) => {
  await userService.remove(req.params.id, req.user.id);
  res.json({ message: 'Utilisateur supprimé' });
});

module.exports = {
  getAll, getById, getStats, getRoles, getDepartments,
  getLogs, create, update, toggleActive, resetPassword, remove,
};
