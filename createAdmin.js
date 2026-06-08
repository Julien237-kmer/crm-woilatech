// scripts/createAdmin.js
// Lance ce script UNE SEULE FOIS pour créer le premier compte ADMIN
// node scripts/createAdmin.js
require('dotenv').config();
const bcrypt = require('bcryptjs');
const mysql  = require('mysql2/promise');

async function main() {
  const conn = await mysql.createConnection({
    host:     process.env.DB_HOST     || 'localhost',
    port:     process.env.DB_PORT     || 3306,
    database: process.env.DB_NAME     || 'crm_woilatech',
    user:     process.env.DB_USER     || 'root',
    password: process.env.DB_PASSWORD || '',
  });

  // Données du compte admin
  const admin = {
    firstName: 'Armel',
    lastName:  'Nkoulou',
    email:     'armel.nkoulou@woilatech.com',
    password:  'WoilaTech2024!',
  };

  console.log('\n🔐 Création du compte administrateur...');

  // Vérifier que le rôle ADMIN existe
  const [roles] = await conn.query("SELECT id FROM roles WHERE name = 'ADMIN' LIMIT 1");
  if (!roles.length) {
    console.error('❌ Rôle ADMIN introuvable. Avez-vous exécuté crm_woilatech.sql ?');
    process.exit(1);
  }

  // Vérifier que l'email n'existe pas déjà
  const [existing] = await conn.query('SELECT id FROM users WHERE email = ?', [admin.email]);
  if (existing.length) {
    console.log(`⚠️  Un compte avec l'email ${admin.email} existe déjà.`);
    await conn.end();
    return;
  }

  const hash = await bcrypt.hash(admin.password, 12);
  const [result] = await conn.query(
    `INSERT INTO users (role_id, first_name, last_name, email, password_hash, is_active, password_changed_at)
     VALUES (?, ?, ?, ?, ?, 1, NOW())`,
    [roles[0].id, admin.firstName, admin.lastName, admin.email, hash]
  );

  console.log(`\n✅ Compte ADMIN créé avec succès !`);
  console.log(`   ID      : ${result.insertId}`);
  console.log(`   Nom     : ${admin.firstName} ${admin.lastName}`);
  console.log(`   Email   : ${admin.email}`);
  console.log(`   Mot de passe : ${admin.password}`);
  console.log(`\n⚠️  Changez ce mot de passe dès la première connexion !\n`);

  await conn.end();
}

main().catch(err => {
  console.error('❌ Erreur :', err.message);
  process.exit(1);
});
