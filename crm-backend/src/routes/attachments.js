// src/routes/attachments.js
// Pièces jointes liées à un client (devis, contrats, documents)
const router  = require('express').Router();
const path    = require('path');
const fs      = require('fs');
const multer  = require('multer');
const { pool }         = require('../config/database');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { verifyToken }  = require('../middleware/auth');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// ── Contrôle d'accès : un COMMERCIAL n'accède qu'à ses clients ──
async function assertClientAccess(user, clientId) {
  const [[role]]   = await pool.query('SELECT name FROM roles WHERE id = ?', [user.role_id]);
  const [[client]] = await pool.query('SELECT assigned_to FROM clients WHERE id = ?', [clientId]);
  if (!client) throw new AppError('Client introuvable', 404);
  if (role?.name === 'COMMERCIAL' && client.assigned_to !== user.id) {
    throw new AppError('Accès refusé', 403);
  }
}

// ── Configuration multer ──────────────────────────────────────
const ALLOWED = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/png', 'image/jpeg', 'image/webp',
  'text/plain', 'text/csv',
];

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext  = path.extname(file.originalname);
    const safe = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, safe);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 Mo
  fileFilter: (req, file, cb) => {
    if (ALLOWED.includes(file.mimetype)) return cb(null, true);
    cb(new AppError('Type de fichier non autorisé', 400));
  },
});

router.use(verifyToken);

// Lister les pièces jointes d'un client
router.get('/client/:clientId', asyncHandler(async (req, res) => {
  await assertClientAccess(req.user, req.params.clientId);
  const [rows] = await pool.query(
    `SELECT a.id, a.original_name, a.mime_type, a.size_bytes, a.created_at,
            CONCAT(u.first_name, ' ', u.last_name) AS uploaded_by_name
     FROM attachments a
     LEFT JOIN users u ON u.id = a.uploaded_by
     WHERE a.client_id = ?
     ORDER BY a.created_at DESC`,
    [req.params.clientId]
  );
  res.json({ data: rows });
}));

// Uploader une pièce jointe pour un client
router.post('/client/:clientId', upload.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('Aucun fichier reçu', 400);

  try {
    await assertClientAccess(req.user, req.params.clientId);
  } catch (err) {
    fs.unlink(path.join(UPLOAD_DIR, req.file.filename), () => {});
    throw err;
  }

  const [result] = await pool.query(
    `INSERT INTO attachments
       (client_id, uploaded_by, file_name, original_name, mime_type, size_bytes)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      req.params.clientId,
      req.user.id,
      req.file.filename,
      req.file.originalname,
      req.file.mimetype,
      req.file.size,
    ]
  );

  res.status(201).json({
    message: 'Pièce jointe ajoutée',
    data: {
      id: result.insertId,
      original_name: req.file.originalname,
      mime_type: req.file.mimetype,
      size_bytes: req.file.size,
      created_at: new Date(),
    },
  });
}));

// Télécharger une pièce jointe (route authentifiée, contrôle d'accès)
router.get('/:id/download', asyncHandler(async (req, res) => {
  const [[att]] = await pool.query(
    'SELECT client_id, file_name, original_name, mime_type FROM attachments WHERE id = ?',
    [req.params.id]
  );
  if (!att) throw new AppError('Pièce jointe introuvable', 404);
  await assertClientAccess(req.user, att.client_id);

  const filePath = path.join(UPLOAD_DIR, path.basename(att.file_name)); // basename = anti path traversal
  if (!fs.existsSync(filePath)) throw new AppError('Fichier introuvable sur le serveur', 404);

  res.download(filePath, att.original_name);
}));

// Supprimer une pièce jointe (contrôle d'accès)
router.delete('/:id', asyncHandler(async (req, res) => {
  const [[att]] = await pool.query(
    'SELECT client_id, file_name FROM attachments WHERE id = ?',
    [req.params.id]
  );
  if (!att) throw new AppError('Pièce jointe introuvable', 404);
  await assertClientAccess(req.user, att.client_id);

  await pool.query('DELETE FROM attachments WHERE id = ?', [req.params.id]);
  fs.unlink(path.join(UPLOAD_DIR, path.basename(att.file_name)), () => {}); // best-effort

  res.json({ message: 'Pièce jointe supprimée' });
}));

module.exports = router;
