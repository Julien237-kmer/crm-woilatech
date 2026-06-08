// src/routes/tasks.js
const router = require('express').Router();
const { asyncHandler } = require('../middleware/errorHandler');
const { verifyToken }  = require('../middleware/auth');
const { auditLog }     = require('../middleware/auditLog');
const taskService      = require('../services/taskService');
const { taskValidators } = require('../validators');

router.use(verifyToken);

router.get('/',      asyncHandler(async (req, res) => {
  res.json(await taskService.getAll(req.query, req.user));
}));

router.get('/:id',   asyncHandler(async (req, res) => {
  res.json({ data: await taskService.getById(req.params.id) });
}));

router.post('/',
  taskValidators.create,
  auditLog('CREATE', 'tasks'),
  asyncHandler(async (req, res) => {
    const task = await taskService.create(req.body, req.user.id);
    res.status(201).json({ message: 'Tâche créée', data: task });
  })
);

router.put('/:id',
  taskValidators.update,
  auditLog('UPDATE', 'tasks'),
  asyncHandler(async (req, res) => {
    const task = await taskService.update(req.params.id, req.body);
    res.json({ message: 'Tâche mise à jour', data: task });
  })
);

router.delete('/:id',
  auditLog('DELETE', 'tasks'),
  asyncHandler(async (req, res) => {
    await taskService.remove(req.params.id);
    res.json({ message: 'Tâche supprimée' });
  })
);

module.exports = router;
