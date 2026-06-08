// src/services/taskService.js
const { pool }     = require('../config/database');
const { AppError } = require('../middleware/errorHandler');

async function getAll({ page = 1, limit = 20, status, priority, assignedTo, clientId, today }, user) {
  const offset = (page - 1) * limit;
  const where  = ['1=1'];
  const params = [];

  if (user.role === 'COMMERCIAL') {
    where.push('t.assigned_to = ?');
    params.push(user.id);
  } else if (assignedTo) {
    where.push('t.assigned_to = ?');
    params.push(assignedTo);
  }

  if (status)   { where.push('t.status = ?');   params.push(status); }
  if (priority) { where.push('t.priority = ?'); params.push(priority); }
  if (clientId) { where.push('t.client_id = ?'); params.push(clientId); }

  // Tableau de bord du jour
  if (today === 'true') {
    where.push('DATE(t.due_date) = CURDATE()');
  }

  const whereClause = where.join(' AND ');

  const [rows] = await pool.query(
    `SELECT t.id, t.title, t.description, t.priority, t.status,
            t.due_date, t.reminder_at, t.completed_at, t.created_at,
            CONCAT(u.first_name, ' ', u.last_name) AS assigned_to_name,
            c.first_name AS client_first, c.last_name AS client_last, c.id AS client_id
     FROM tasks t
     JOIN users u ON u.id = t.assigned_to
     LEFT JOIN clients c ON c.id = t.client_id
     WHERE ${whereClause}
     ORDER BY
       FIELD(t.priority,'HAUTE','NORMALE','BASSE'),
       t.due_date ASC
     LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM tasks t WHERE ${whereClause}`, params
  );

  return { data: rows, total, page: Number(page), limit: Number(limit) };
}

async function getById(id) {
  const [rows] = await pool.query(
    `SELECT t.*, CONCAT(u.first_name, ' ', u.last_name) AS assigned_to_name
     FROM tasks t JOIN users u ON u.id = t.assigned_to WHERE t.id = ?`,
    [id]
  );
  if (!rows.length) throw new AppError('Tâche introuvable', 404);
  return rows[0];
}

async function create(data, userId) {
  const [result] = await pool.query(
    `INSERT INTO tasks
      (client_id, assigned_to, created_by, title, description,
       priority, status, due_date, reminder_at)
     VALUES (?, ?, ?, ?, ?, ?, 'EN_ATTENTE', ?, ?)`,
    [
      data.clientId    || null,
      data.assignedTo  || userId,
      userId,
      data.title,
      data.description || null,
      data.priority    || 'NORMALE',
      data.dueDate,
      data.reminderAt  || null,
    ]
  );

  // Si reminder_at est défini → créer une notification
  if (data.reminderAt) {
    await pool.query(
      `INSERT INTO notifications (user_id, task_id, type, title, message)
       VALUES (?, ?, 'RAPPEL_TACHE', ?, ?)`,
      [
        data.assignedTo || userId,
        result.insertId,
        `Rappel : ${data.title}`,
        `Tâche à traiter avant le ${data.dueDate}`,
      ]
    );
  }

  return getById(result.insertId);
}

async function update(id, data) {
  const [existing] = await pool.query('SELECT * FROM tasks WHERE id = ?', [id]);
  if (!existing.length) throw new AppError('Tâche introuvable', 404);

  // Si on passe à TERMINEE → enregistrer completed_at
  const completedAt = data.status === 'TERMINEE' ? new Date() : existing[0].completed_at;

  await pool.query(
    `UPDATE tasks SET
      title       = COALESCE(?, title),
      description = COALESCE(?, description),
      priority    = COALESCE(?, priority),
      status      = COALESCE(?, status),
      due_date    = COALESCE(?, due_date),
      reminder_at = COALESCE(?, reminder_at),
      completed_at = ?
     WHERE id = ?`,
    [
      data.title       || null,
      data.description || null,
      data.priority    || null,
      data.status      || null,
      data.dueDate     || null,
      data.reminderAt  || null,
      completedAt,
      id,
    ]
  );
  return getById(id);
}

async function remove(id) {
  const [rows] = await pool.query('SELECT id FROM tasks WHERE id = ?', [id]);
  if (!rows.length) throw new AppError('Tâche introuvable', 404);
  await pool.query('DELETE FROM tasks WHERE id = ?', [id]);
}

module.exports = { getAll, getById, create, update, remove };
