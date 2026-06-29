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
  const [rows] = await pool.query(
    `SELECT a.id, a.original_name, a.file_name, a.mime_type, a.size_bytes, a.created_at,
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

  // Vérifier que le client existe
  const [client] = await pool.query('SELECT id FROM clients WHERE id = ?', [req.params.clientId]);
  if (!client.length) {
    fs.unlink(path.join(UPLOAD_DIR, req.file.filename), () => {});
    throw new AppError('Client introuvable', 404);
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
      file_name: req.file.filename,
      mime_type: req.file.mimetype,
      size_bytes: req.file.size,
      created_at: new Date(),
    },
  });
}));

// Supprimer une pièce jointe
router.delete('/:id', asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT file_name FROM attachments WHERE id = ?', [req.params.id]);
  if (!rows.length) throw new AppError('Pièce jointe introuvable', 404);

  await pool.query('DELETE FROM attachments WHERE id = ?', [req.params.id]);
  fs.unlink(path.join(UPLOAD_DIR, rows[0].file_name), () => {}); // best-effort

  res.json({ message: 'Pièce jointe supprimée' });
}));

module.exports = router;
