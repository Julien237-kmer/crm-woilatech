// src/services/reportingService.js
// Toutes les requêtes analytiques pour le Module 5
const { pool } = require('../config/database');

// ── KPIs principaux du tableau de bord ───────────────────────
async function getDashboardKPIs(user) {
  const scopeFilter = user.role === 'COMMERCIAL'
    ? 'AND c.assigned_to = ' + pool.escape(user.id)
    : '';

  // 1. Nombre total de prospects actifs (non terminaux)
  const [[{ totalProspects }]] = await pool.query(`
    SELECT COUNT(*) AS totalProspects
    FROM clients c
    JOIN prospect_states ps ON ps.id = c.current_state_id
    WHERE c.client_type = 'PROSPECT' AND ps.is_terminal = 0 ${scopeFilter}
  `);

  // 2. Nouveaux prospects cette semaine
  const [[{ newThisWeek }]] = await pool.query(`
    SELECT COUNT(*) AS newThisWeek FROM clients c
    WHERE c.client_type = 'PROSPECT'
      AND c.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY) ${scopeFilter}
  `);

  // 3. Taux de conversion (Gagné / total traité ce mois)
  const [[{ won, total: totalThisMonth }]] = await pool.query(`
    SELECT
      SUM(ps.is_won = 1) AS won,
      COUNT(*)           AS total
    FROM clients c
    JOIN prospect_states ps ON ps.id = c.current_state_id
    WHERE ps.is_terminal = 1
      AND c.updated_at >= DATE_FORMAT(NOW(), '%Y-%m-01') ${scopeFilter}
  `);
  const conversionRate = totalThisMonth > 0
    ? Math.round((won / totalThisMonth) * 100) : 0;

  // 4. CA potentiel total en cours
  const [[{ potentialRevenue }]] = await pool.query(`
    SELECT COALESCE(SUM(c.estimated_value * c.probability / 100), 0) AS potentialRevenue
    FROM clients c
    JOIN prospect_states ps ON ps.id = c.current_state_id
    WHERE ps.is_terminal = 0 ${scopeFilter}
  `);

  // 5. Tâches du jour
  const [[{ tasksToday }]] = await pool.query(`
    SELECT COUNT(*) AS tasksToday FROM tasks
    WHERE DATE(due_date) = CURDATE()
      AND status NOT IN ('TERMINEE','ANNULEE')
      ${user.role === 'COMMERCIAL' ? 'AND assigned_to = ' + pool.escape(user.id) : ''}
  `);

  return {
    totalProspects,
    newThisWeek,
    conversionRate,
    potentialRevenue: Math.round(potentialRevenue),
    tasksToday,
  };
}

// ── Répartition par étape Kanban ──────────────────────────────
async function getProspectsByState(user) {
  const scopeFilter = user.role === 'COMMERCIAL'
    ? 'AND c.assigned_to = ' + pool.escape(user.id) : '';

  const [rows] = await pool.query(`
    SELECT ps.name AS state, ps.color, ps.is_terminal, ps.is_won,
           COUNT(c.id) AS count,
           COALESCE(SUM(c.estimated_value), 0) AS total_value
    FROM prospect_states ps
    LEFT JOIN clients c ON c.current_state_id = ps.id ${scopeFilter}
    GROUP BY ps.id, ps.name, ps.color, ps.position, ps.is_terminal, ps.is_won
    ORDER BY ps.position
  `);
  return rows;
}

// ── Évolution hebdomadaire (12 dernières semaines) ────────────
async function getWeeklyTrend() {
  const [rows] = await pool.query(`
    SELECT
      YEARWEEK(created_at, 1)   AS week_key,
      DATE_FORMAT(MIN(created_at), '%d/%m') AS week_label,
      COUNT(*) AS prospects_count,
      SUM(CASE WHEN client_type = 'ACTIF' THEN 1 ELSE 0 END) AS clients_count
    FROM clients
    WHERE created_at >= DATE_SUB(NOW(), INTERVAL 12 WEEK)
    GROUP BY YEARWEEK(created_at, 1)
    ORDER BY week_key
  `);
  return rows;
}

// ── Performance par commercial ────────────────────────────────
async function getPerformanceByCommercial() {
  const [rows] = await pool.query(`
    SELECT
      CONCAT(u.first_name, ' ', u.last_name) AS commercial,
      COUNT(c.id)                             AS total_prospects,
      SUM(ps.is_won = 1)                      AS won,
      ROUND(SUM(ps.is_won = 1) / COUNT(c.id) * 100, 1) AS conversion_rate,
      COALESCE(SUM(CASE WHEN ps.is_won = 1 THEN c.estimated_value ELSE 0 END), 0) AS revenue_won
    FROM users u
    JOIN roles r ON r.id = u.role_id AND r.name = 'COMMERCIAL'
    LEFT JOIN clients c ON c.assigned_to = u.id
    LEFT JOIN prospect_states ps ON ps.id = c.current_state_id
    WHERE u.is_active = 1
    GROUP BY u.id, u.first_name, u.last_name
    ORDER BY won DESC
  `);
  return rows;
}

// ── Sources des prospects ─────────────────────────────────────
async function getSourceStats() {
  const [rows] = await pool.query(`
    SELECT source, COUNT(*) AS count,
           ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 1) AS percentage
    FROM clients
    GROUP BY source
    ORDER BY count DESC
  `);
  return rows;
}

module.exports = {
  getDashboardKPIs,
  getProspectsByState,
  getWeeklyTrend,
  getPerformanceByCommercial,
  getSourceStats,
};
