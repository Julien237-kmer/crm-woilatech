// src/controllers/clientController.js
const { validationResult } = require('express-validator');
const clientService = require('../services/clientService');
const { asyncHandler } = require('../middleware/errorHandler');

const getAll = asyncHandler(async (req, res) => {
  const result = await clientService.getAll(req.query, req.user);
  res.json(result);
});

const getById = asyncHandler(async (req, res) => {
  const client = await clientService.getById(req.params.id, req.user);
  res.json({ data: client });
});

const create = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: 'Données invalides', errors: errors.array() });
  }
  const client = await clientService.create(req.body, req.user.id);
  res.status(201).json({ message: 'Client créé avec succès', data: client });
});

const update = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: 'Données invalides', errors: errors.array() });
  }
  const client = await clientService.update(req.params.id, req.body, req.user);
  res.json({ message: 'Client mis à jour', data: client });
});

const remove = asyncHandler(async (req, res) => {
  await clientService.remove(req.params.id);
  res.json({ message: 'Client supprimé' });
});

const getTimeline = asyncHandler(async (req, res) => {
  const timeline = await clientService.getTimeline(req.params.id);
  res.json({ data: timeline });
});

module.exports = { getAll, getById, create, update, remove, getTimeline };
