// src/middleware/auth.js
// Vérifie le token JWT sur chaque requête protégée
const jwt  = require('jsonwebtoken');
const { pool } = require('../config/database');

// ── Vérifie que le token est valide ──────────────────────────
async function verifyToken(req, res, next) {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Token manquant ou mal formé' });
    }

    const token = header.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Vérifie que l'utilisateur existe encore et est actif
    const [rows] = await pool.query(
      'SELECT id, role_id, first_name, last_name, email, is_active FROM users WHERE id = ?',
      [decoded.id]
    );

    if (!rows.length || !rows[0].is_active) {
      return res.status(401).json({ message: 'Compte introuvable ou désactivé' });
    }

    req.user = rows[0]; // on attache l'utilisateur à la requête
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Session expirée, reconnectez-vous' });
    }
    return res.status(401).json({ message: 'Token invalide' });
  }
}

// ── Vérifie le rôle de l'utilisateur ─────────────────────────
// Usage : requireRole('ADMIN') ou requireRole('ADMIN', 'MANAGER')
function requireRole(...roles) {
  return async (req, res, next) => {
    try {
      const [rows] = await pool.query(
        'SELECT name FROM roles WHERE id = ?',
        [req.user.role_id]
      );
      const roleName = rows[0]?.name;
      if (!roleName || !roles.includes(roleName)) {
        return res.status(403).json({
          message: `Accès refusé. Rôle requis : ${roles.join(' ou ')}`,
        });
      }
      req.user.role = roleName;
      next();
    } catch {
      return res.status(500).json({ message: 'Erreur serveur lors de la vérification du rôle' });
    }
  };
}

module.exports = { verifyToken, requireRole };
