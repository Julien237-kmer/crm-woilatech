// src/routes/emails.js — Envoi d'un email à un client + trace en interaction
const router = require('express').Router();
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { verifyToken } = require('../middleware/auth');
const { auditLog }    = require('../middleware/auditLog');
const { pool }        = require('../config/database');
const { sendEmail, isConfigured } = require('../services/emailService');
const { body, validationResult } = require('express-validator');

router.use(verifyToken);

// Indique au frontend si un vrai SMTP est branché (pour l'UI)
router.get('/status', asyncHandler(async (req, res) => {
  res.json({ data: { configured: isConfigured } });
}));

// Envoyer un email à un client
router.post('/',
  [
    body('clientId').isInt({ min: 1 }).withMessage('Client requis'),
    body('subject').trim().notEmpty().withMessage('Sujet requis'),
    body('body').trim().notEmpty().withMessage('Message requis'),
  ],
  auditLog('EMAIL', 'interactions'),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Données invalides', errors: errors.array() });
    }

    const { clientId, subject, body: content } = req.body;

    // Récupère le client + vérifie l'accès (un commercial n'écrit qu'à SES clients)
    const [[client]] = await pool.query(
      `SELECT id, first_name, last_name, email, assigned_to FROM clients WHERE id = ?`,
      [clientId]
    );
    if (!client) throw new AppError('Client introuvable', 404);
    if (req.user.role === 'COMMERCIAL' && client.assigned_to !== req.user.id) {
      throw new AppError("Ce client ne vous est pas assigné", 403);
    }
    if (!client.email) throw new AppError("Ce client n'a pas d'adresse email", 400);

    // Adresse de réponse = email de l'expéditeur connecté (si dispo)
    const [[me]] = await pool.query('SELECT email FROM users WHERE id = ?', [req.user.id]);

    // Envoi (ou simulation si SMTP non configuré)
    const result = await sendEmail({
      to: client.email,
      subject,
      text: content,
      html: `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#1B4332;white-space:pre-wrap">${
        content.replace(/&/g, '&amp;').replace(/</g, '&lt;')
      }</div>`,
      replyTo: me?.email || undefined,
    });

    // Trace l'email comme interaction sortante
    const [ins] = await pool.query(
      `INSERT INTO interactions
        (client_id, user_id, type, direction, subject, content, follow_up_required)
       VALUES (?, ?, 'EMAIL', 'SORTANT', ?, ?, 0)`,
      [clientId, req.user.id, subject, content]
    );

    res.status(201).json({
      message: result.sent
        ? 'Email envoyé et enregistré'
        : 'Email enregistré (SMTP non configuré — envoi simulé)',
      data: { id: ins.insertId, sent: result.sent },
    });
  })
);

module.exports = router;
