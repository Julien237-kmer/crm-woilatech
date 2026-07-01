// src/services/emailService.js — Envoi d'emails via SMTP (nodemailer)
//
// Configuration via .env :
//   SMTP_HOST=smtp.gmail.com
//   SMTP_PORT=587
//   SMTP_SECURE=false          # true pour le port 465
//   SMTP_USER=compte@exemple.com
//   SMTP_PASS=motdepasse_ou_app_password
//   SMTP_FROM="WoilaTech CRM <compte@exemple.com>"
//
// Si SMTP_HOST/SMTP_USER ne sont pas définis, on bascule sur un transport
// « jsonTransport » : le mail est construit et journalisé mais PAS envoyé.
// Cela évite tout crash en dev et permet de brancher un vrai SMTP plus tard.

const nodemailer = require('nodemailer');
const logger = require('../config/logger');

const isConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);

let transporter;

function getTransporter() {
  if (transporter) return transporter;

  if (isConfigured) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: String(process.env.SMTP_SECURE) === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  } else {
    // Mode dégradé : ne part jamais réellement, sérialise le message en JSON.
    transporter = nodemailer.createTransport({ jsonTransport: true });
    logger.warn(
      '✉️  SMTP non configuré (SMTP_HOST/SMTP_USER absents) — les emails sont journalisés mais NON envoyés.'
    );
  }
  return transporter;
}

/**
 * Envoie un email.
 * @returns {Promise<{sent: boolean, messageId?: string}>}
 */
async function sendEmail({ to, subject, text, html, replyTo }) {
  if (!to) throw new Error('Destinataire manquant');

  const from = process.env.SMTP_FROM || 'WoilaTech CRM <no-reply@woilatech.com>';
  const info = await getTransporter().sendMail({
    from, to, subject, text, html, replyTo,
  });

  if (!isConfigured) {
    logger.info(`✉️  [SIMULÉ] Email à ${to} — sujet « ${subject} »`);
    return { sent: false, messageId: info.messageId };
  }

  logger.info(`✉️  Email envoyé à ${to} — id ${info.messageId}`);
  return { sent: true, messageId: info.messageId };
}

module.exports = { sendEmail, isConfigured };
