// src/routes/auth.js
const router = require('express').Router();
const ctrl   = require('../controllers/authController');
const { verifyToken } = require('../middleware/auth');
const { authValidators } = require('../validators');

router.post('/login',           authValidators.login,          ctrl.login);
router.get('/me',               verifyToken,                   ctrl.getProfile);
router.put('/change-password',  verifyToken, authValidators.changePassword, ctrl.changePassword);

module.exports = router;
