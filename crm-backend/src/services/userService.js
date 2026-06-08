// src/services/userService.js
// Module 6 — Gestion complète des utilisateurs & rôles
const bcrypt     = require('bcryptjs');
const { pool }   = require('../config/database');
const { AppError } = require('../middleware/errorHandler');

// ── Lister tous les utilisateurs ──────────────────────────────
async function getAll({ page = 1, limit = 20, search = '', roleId = '', isActive = '' }) {
  const offset = (page - 1) * limit;
  const where  = ['1=1'];
  const params = [];

  if (search) {
    where.push(`(u.first_name LIKE ? OR u.last_name LIKE ? OR u.email LIKE ?)`);
    const s = `%${search}%`;
    params.push(s, s, s);
  }
  if (roleId)   { where.push('u.role_id = ?');   params.push(roleId); }
  if (isActive !== '') { where.push('u.is_active = ?'); params.push(Number(isActive)); }

  const whereClause = where.join(' AND ');

  const [rows] = await pool.query(
    `SELECT
       u.id, u.first_name, u.last_name, u.email, u.phone,
       u.is_active, u.last_login, u.created_at,
       r.id   AS role_id,   r.name AS role,
       d.id   AS dept_id,   d.name AS department,
       (SELECT COUNT(*) FROM clients WHERE assigned_to = u.id) AS clients_count,
       (SELECT COUNT(*) FROM tasks   WHERE assigned_to = u.id AND status != 'TERMINEE') AS open_tasks_count
     FROM users u
     JOIN roles r ON r.id = u.role_id
     LEFT JOIN departments d ON d.id = u.department_id
     WHERE ${whereClause}
     ORDER BY u.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM users u WHERE ${whereClause}`,
    params
  );

  return { data: rows, total, page: Number(page), limit: Number(limit) };
}

// ── Obtenir un utilisateur par ID ─────────────────────────────
async function getById(id) {
  const [rows] = await pool.query(
    `SELECT u.id, u.first_name, u.last_name, u.email, u.phone,
            u.is_active, u.last_login, u.password_changed_at, u.created_at,
            r.id AS role_id, r.name AS role,
            d.id AS dept_id, d.name AS department
     FROM users u
     JOIN roles r ON r.id = u.role_id
     LEFT JOIN departments d ON d.id = u.department_id
     WHERE u.id = ?`,
    [id]
  );
  if (!rows.length) throw new AppError('Utilisateur introuvable', 404);
  return rows[0];
}

// ── Créer un utilisateur ──────────────────────────────────────
async function create(data) {
  // Vérifier que l'email n'existe pas déjà
  const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [data.email.toLowerCase()]);
  if (existing.length) throw new AppError('Cet email est déjà utilisé', 409);

  // Vérifier que le rôle existe
  const [roles] = await pool.query('SELECT id FROM roles WHERE id = ?', [data.roleId]);
  if (!roles.length) throw new AppError('Rôle invalide', 400);

  if (!data.password || data.password.length < 8) {
    throw new AppError('Le mot de passe doit faire au moins 8 caractères', 400);
  }

  const hash = await bcrypt.hash(data.password, 12);

  const [result] = await pool.query(
    `INSERT INTO users
      (role_id, department_id, first_name, last_name, email, phone, password_hash, is_active, password_changed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, NOW())`,
    [
      data.roleId,
      data.departmentId || null,
      data.firstName.trim(),
      data.lastName.trim(),
      data.email.toLowerCase().trim(),
      data.phone || null,
      hash,
    ]
  );

  return getById(result.insertId);
}

// ── Mettre à jour un utilisateur ─────────────────────────────
async function update(id, data) {
  const [existing] = await pool.query('SELECT id FROM users WHERE id = ?', [id]);
  if (!existing.length) throw new AppError('Utilisateur introuvable', 404);

  // Vérifier unicité email si changé
  if (data.email) {
    const [dup] = await pool.query('SELECT id FROM users WHERE email = ? AND id != ?', [data.email.toLowerCase(), id]);
    if (dup.length) throw new AppError('Cet email est déjà utilisé', 409);
  }

  await pool.query(
    `UPDATE users SET
      role_id       = COALESCE(?, role_id),
      department_id = COALESCE(?, department_id),
      first_name    = COALESCE(?, first_name),
      last_name     = COALESCE(?, last_name),
      email         = COALESCE(?, email),
      phone         = COALESCE(?, phone)
     WHERE id = ?`,
    [
      data.roleId        || null,
      data.departmentId  || null,
      data.firstName     || null,
      data.lastName      || null,
      data.email ? data.email.toLowerCase() : null,
      data.phone         || null,
      id,
    ]
  );

  return getById(id);
}

// ── Activer / Désactiver un utilisateur ───────────────────────
async function toggleActive(id, requesterId) {
  if (Number(id) === Number(requesterId)) {
    throw new AppError('Vous ne pouvez pas désactiver votre propre compte', 400);
  }

  const [rows] = await pool.query('SELECT id, is_active FROM users WHERE id = ?', [id]);
  if (!rows.length) throw new AppError('Utilisateur introuvable', 404);

  const newStatus = rows[0].is_active ? 0 : 1;
  await pool.query('UPDATE users SET is_active = ? WHERE id = ?', [newStatus, id]);

  return { id: Number(id), is_active: Boolean(newStatus) };
}

// ── Réinitialiser le mot de passe (admin force) ───────────────
async function resetPassword(id, newPassword) {
  if (!newPassword || newPassword.length < 8) {
    throw new AppError('Le mot de passe doit faire au moins 8 caractères', 400);
  }

  const [rows] = await pool.query('SELECT id FROM users WHERE id = ?', [id]);
  if (!rows.length) throw new AppError('Utilisateur introuvable', 404);

  const hash = await bcrypt.hash(newPassword, 12);
  await pool.query(
    'UPDATE users SET password_hash = ?, password_changed_at = NOW() WHERE id = ?',
    [hash, id]
  );
}

// ── Supprimer un utilisateur ──────────────────────────────────
async function remove(id, requesterId) {
  if (Number(id) === Number(requesterId)) {
    throw new AppError('Vous ne pouvez pas supprimer votre propre compte', 400);
  }

  const [rows] = await pool.query('SELECT id FROM users WHERE id = ?', [id]);
  if (!rows.length) throw new AppError('Utilisateur introuvable', 404);

  // Réassigner les clients à personne avant suppression
  await pool.query('UPDATE clients SET assigned_to = NULL WHERE assigned_to = ?', [id]);
  await pool.query('DELETE FROM users WHERE id = ?', [id]);
}

// ── Statistiques globales des utilisateurs ────────────────────
async function getStats() {
  const [[stats]] = await pool.query(`
    SELECT
      COUNT(*)                                     AS total,
      SUM(is_active = 1)                           AS active,
      SUM(is_active = 0)                           AS inactive,
      SUM(r.name = 'ADMIN')                        AS admins,
      SUM(r.name = 'MANAGER')                      AS managers,
      SUM(r.name = 'COMMERCIAL')                   AS commerciaux,
      SUM(u.last_login >= DATE_SUB(NOW(), INTERVAL 7 DAY)) AS active_this_week
    FROM users u JOIN roles r ON r.id = u.role_id
  `);
  return stats;
}

// ── Logs d'un utilisateur ─────────────────────────────────────
async function getLogs(userId, { page = 1, limit = 30 } = {}) {
  const offset = (page - 1) * limit;
  const [rows] = await pool.query(
    `SELECT id, entity_type, entity_id, action, ip_address, created_at
     FROM action_logs
     WHERE user_id = ?
     ORDER BY created_at DESC
     LIMIT ? OFFSET ?`,
    [userId, Number(limit), Number(offset)]
  );
  const [[{ total }]] = await pool.query(
    'SELECT COUNT(*) AS total FROM action_logs WHERE user_id = ?', [userId]
  );
  return { data: rows, total };
}

// ── Lister les rôles ──────────────────────────────────────────
async function getRoles() {
  const [rows] = await pool.query('SELECT id, name, description FROM roles ORDER BY id');
  return rows;
}

// ── Lister les départements ───────────────────────────────────
async function getDepartments() {
  const [rows] = await pool.query('SELECT id, name FROM departments ORDER BY name');
  return rows;
}

module.exports = {
  getAll, getById, create, update,
  toggleActive, resetPassword, remove,
  getStats, getLogs, getRoles, getDepartments,
};
