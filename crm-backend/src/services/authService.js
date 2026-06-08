// src/services/authService.js
// Toute la logique métier de l'auth est ici — le controller ne fait qu'appeler
const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const { pool }     = require('../config/database');
const { AppError } = require('../middleware/errorHandler');

// ── Connexion ─────────────────────────────────────────────────
async function login(email, password) {
  // 1. Trouver l'utilisateur
  const [rows] = await pool.query(
    `SELECT u.id, u.first_name, u.last_name, u.email,
            u.password_hash, u.is_active, r.name AS role
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE u.email = ?`,
    [email.toLowerCase().trim()]
  );

  const user = rows[0];

  // Message identique que l'email soit inconnu ou le mot de passe faux
  // (évite l'énumération des comptes)
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new AppError('Email ou mot de passe incorrect', 401);
  }

  if (!user.is_active) {
    throw new AppError('Ce compte a été désactivé. Contactez votre administrateur.', 403);
  }

  // 2. Mise à jour last_login
  await pool.query('UPDATE users SET last_login = NOW() WHERE id = ?', [user.id]);

  // 3. Générer le JWT
  const token = jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

  return {
    token,
    user: {
      id:        user.id,
      firstName: user.first_name,
      lastName:  user.last_name,
      email:     user.email,
      role:      user.role,
    },
  };
}

// ── Changer son propre mot de passe ──────────────────────────
async function changePassword(userId, currentPassword, newPassword) {
  const [rows] = await pool.query(
    'SELECT password_hash FROM users WHERE id = ?', [userId]
  );

  if (!rows.length) throw new AppError('Utilisateur introuvable', 404);

  const valid = await bcrypt.compare(currentPassword, rows[0].password_hash);
  if (!valid) throw new AppError('Mot de passe actuel incorrect', 401);

  if (newPassword.length < 8) {
    throw new AppError('Le nouveau mot de passe doit faire au moins 8 caractères', 400);
  }

  const hash = await bcrypt.hash(newPassword, 12);
  await pool.query(
    'UPDATE users SET password_hash = ?, password_changed_at = NOW() WHERE id = ?',
    [hash, userId]
  );
}

// ── Récupérer son profil ──────────────────────────────────────
async function getProfile(userId) {
  const [rows] = await pool.query(
    `SELECT u.id, u.first_name, u.last_name, u.email, u.phone,
            u.last_login, u.created_at,
            r.name AS role,
            d.name AS department
     FROM users u
     JOIN roles r ON r.id = u.role_id
     LEFT JOIN departments d ON d.id = u.department_id
     WHERE u.id = ?`,
    [userId]
  );
  if (!rows.length) throw new AppError('Utilisateur introuvable', 404);
  return rows[0];
}

module.exports = { login, changePassword, getProfile };
