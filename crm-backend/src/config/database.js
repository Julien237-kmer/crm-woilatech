// src/config/database.js
// Pool MySQL — une seule instance pour toute l'application
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host:            process.env.DB_HOST     || 'localhost',
  port:            process.env.DB_PORT     || 3306,
  database:        process.env.DB_NAME     || 'crm_woilatech',
  user:            process.env.DB_USER     || 'root',
  password:        process.env.DB_PASSWORD || '',
  waitForConnections: true,
  connectionLimit:    10,   // max 10 connexions simultanées
  queueLimit:         0,
  timezone:           '+00:00',
  charset:            'utf8mb4',
});

// Vérification au démarrage
async function testConnection() {
  try {
    const conn = await pool.getConnection();
    await conn.ping();
    conn.release();
    console.log('✅  Base de données connectée');
  } catch (err) {
    console.error('❌  Impossible de se connecter à MySQL :', err.message);
    process.exit(1); // on arrête tout si la BDD est inaccessible
  }
}

module.exports = { pool, testConnection };
