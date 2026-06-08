// src/services/clientService.js
// Logique métier complète pour les clients et prospects
const { pool }     = require('../config/database');
const { AppError } = require('../middleware/errorHandler');

// ── Requête de base réutilisable ──────────────────────────────
const BASE_SELECT = `
  SELECT
    c.id, c.client_type, c.first_name, c.last_name, c.email, c.phone,
    c.company, c.company_sector, c.company_size, c.position_title,
    c.source, c.estimated_value, c.probability, c.notes,
    c.created_at, c.updated_at,
    ps.name  AS current_state,
    ps.color AS state_color,
    CONCAT(u.first_name, ' ', u.last_name) AS assigned_to_name,
    u.id AS assigned_to_id
  FROM clients c
  LEFT JOIN prospect_states ps ON ps.id = c.current_state_id
  LEFT JOIN users u             ON u.id  = c.assigned_to
`;

// ── Lister avec filtres et pagination ────────────────────────
async function getAll({ page = 1, limit = 20, type, search, assignedTo, stateId }, user) {
  const offset = (page - 1) * limit;
  const where  = ['1=1'];
  const params = [];

  // Un COMMERCIAL ne voit que ses propres clients
  if (user.role === 'COMMERCIAL') {
    where.push('c.assigned_to = ?');
    params.push(user.id);
  } else if (assignedTo) {
    where.push('c.assigned_to = ?');
    params.push(assignedTo);
  }

  if (type) {
    where.push('c.client_type = ?');
    params.push(type);
  }

  if (stateId) {
    where.push('c.current_state_id = ?');
    params.push(stateId);
  }

  if (search) {
    where.push(`(
      c.first_name LIKE ? OR c.last_name LIKE ?
      OR c.email LIKE ? OR c.company LIKE ?
    )`);
    const s = `%${search}%`;
    params.push(s, s, s, s);
  }

  const whereClause = where.join(' AND ');

  const [rows] = await pool.query(
    `${BASE_SELECT} WHERE ${whereClause} ORDER BY c.created_at DESC LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM clients c WHERE ${whereClause}`,
    params
  );

  return { data: rows, total, page: Number(page), limit: Number(limit) };
}

// ── Obtenir un client par ID ──────────────────────────────────
async function getById(id, user) {
  const [rows] = await pool.query(`${BASE_SELECT} WHERE c.id = ?`, [id]);
  if (!rows.length) throw new AppError('Client introuvable', 404);

  const client = rows[0];

  // Un commercial ne peut pas accéder aux fiches qui ne lui sont pas assignées
  if (user.role === 'COMMERCIAL' && client.assigned_to_id !== user.id) {
    throw new AppError('Accès refusé', 403);
  }

  // On ajoute aussi les interactions récentes
  const [interactions] = await pool.query(
    `SELECT i.id, i.type, i.direction, i.subject, i.content,
            i.duration_minutes, i.occurred_at,
            CONCAT(u.first_name, ' ', u.last_name) AS done_by
     FROM interactions i
     JOIN users u ON u.id = i.user_id
     WHERE i.client_id = ?
     ORDER BY i.occurred_at DESC LIMIT 20`,
    [id]
  );

  const [tasks] = await pool.query(
    `SELECT t.id, t.title, t.priority, t.status, t.due_date,
            CONCAT(u.first_name, ' ', u.last_name) AS assigned_to_name
     FROM tasks t
     JOIN users u ON u.id = t.assigned_to
     WHERE t.client_id = ? AND t.status != 'ANNULEE'
     ORDER BY t.due_date ASC`,
    [id]
  );

  return { ...client, interactions, tasks };
}

// ── Créer un client / prospect ────────────────────────────────
async function create(data, userId) {
  // L'état initial par défaut = "Nouveau" (position 1)
  const [stateRows] = await pool.query(
    'SELECT id FROM prospect_states WHERE position = 1 LIMIT 1'
  );
  const initialStateId = data.current_state_id || stateRows[0]?.id;
  if (!initialStateId) throw new AppError('Aucune étape de pipeline configurée', 500);

  const [result] = await pool.query(
    `INSERT INTO clients
      (assigned_to, current_state_id, client_type, first_name, last_name,
       email, phone, company, company_sector, company_size, position_title,
       source, estimated_value, probability, notes, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.assignedTo      || userId,
      initialStateId,
      data.clientType      || 'PROSPECT',
      data.firstName,
      data.lastName,
      data.email           || null,
      data.phone           || null,
      data.company         || null,
      data.companySector   || null,
      data.companySize     || null,
      data.positionTitle   || null,
      data.source          || 'AUTRE',
      data.estimatedValue  || 0,
      data.probability     || 0,
      data.notes           || null,
      userId,
    ]
  );

  // Enregistrer le premier changement de statut
  await pool.query(
    `INSERT INTO status_history (client_id, from_state_id, to_state_id, changed_by, reason)
     VALUES (?, NULL, ?, ?, 'Création du prospect')`,
    [result.insertId, initialStateId, userId]
  );

  return getById(result.insertId, { role: 'ADMIN' }); // retourner la fiche complète
}

// ── Mettre à jour ─────────────────────────────────────────────
async function update(id, data, user) {
  const [existing] = await pool.query('SELECT * FROM clients WHERE id = ?', [id]);
  if (!existing.length) throw new AppError('Client introuvable', 404);
  const old = existing[0];

  // Si l'état change → on crée une entrée dans status_history
  if (data.currentStateId && data.currentStateId !== old.current_state_id) {
    await pool.query(
      `INSERT INTO status_history (client_id, from_state_id, to_state_id, changed_by, reason)
       VALUES (?, ?, ?, ?, ?)`,
      [id, old.current_state_id, data.currentStateId, user.id, data.stateChangeReason || null]
    );
  }

  await pool.query(
    `UPDATE clients SET
      assigned_to     = COALESCE(?, assigned_to),
      current_state_id = COALESCE(?, current_state_id),
      client_type     = COALESCE(?, client_type),
      first_name      = COALESCE(?, first_name),
      last_name       = COALESCE(?, last_name),
      email           = COALESCE(?, email),
      phone           = COALESCE(?, phone),
      company         = COALESCE(?, company),
      company_sector  = COALESCE(?, company_sector),
      company_size    = COALESCE(?, company_size),
      position_title  = COALESCE(?, position_title),
      estimated_value = COALESCE(?, estimated_value),
      probability     = COALESCE(?, probability),
      notes           = COALESCE(?, notes)
    WHERE id = ?`,
    [
      data.assignedTo     || null,
      data.currentStateId || null,
      data.clientType     || null,
      data.firstName      || null,
      data.lastName       || null,
      data.email          || null,
      data.phone          || null,
      data.company        || null,
      data.companySector  || null,
      data.companySize    || null,
      data.positionTitle  || null,
      data.estimatedValue !== undefined ? data.estimatedValue : null,
      data.probability    !== undefined ? data.probability    : null,
      data.notes          || null,
      id,
    ]
  );

  return getById(id, { role: 'ADMIN' });
}

// ── Supprimer ─────────────────────────────────────────────────
async function remove(id) {
  const [rows] = await pool.query('SELECT id FROM clients WHERE id = ?', [id]);
  if (!rows.length) throw new AppError('Client introuvable', 404);
  await pool.query('DELETE FROM clients WHERE id = ?', [id]);
}

// ── Timeline chronologique ────────────────────────────────────
async function getTimeline(clientId) {
  const [rows] = await pool.query(
    `(SELECT 'interaction' AS entry_type, i.id, i.type AS subtype,
             i.subject AS title, i.content AS detail,
             i.occurred_at AS entry_date,
             CONCAT(u.first_name, ' ', u.last_name) AS actor
      FROM interactions i JOIN users u ON u.id = i.user_id
      WHERE i.client_id = ?)
     UNION ALL
     (SELECT 'statut' AS entry_type, sh.id, ps.name AS subtype,
             CONCAT('Passage vers : ', ps.name) AS title,
             sh.reason AS detail,
             sh.changed_at AS entry_date,
             CONCAT(u.first_name, ' ', u.last_name) AS actor
      FROM status_history sh
      JOIN prospect_states ps ON ps.id = sh.to_state_id
      LEFT JOIN users u ON u.id = sh.changed_by
      WHERE sh.client_id = ?)
     ORDER BY entry_date DESC`,
    [clientId, clientId]
  );
  return rows;
}

module.exports = { getAll, getById, create, update, remove, getTimeline };
