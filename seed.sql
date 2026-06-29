-- seed.sql — données de référence minimales pour démarrer
SET NAMES utf8mb4;

-- Rôles (les noms doivent rester ADMIN / MANAGER / COMMERCIAL — utilisés dans le code)
INSERT INTO roles (name, description) VALUES
  ('ADMIN',      'Administrateur — accès total'),
  ('MANAGER',    'Manager — vue équipe'),
  ('COMMERCIAL', 'Commercial — ses propres clients')
ON DUPLICATE KEY UPDATE description = VALUES(description);

-- Départements
INSERT INTO departments (name) VALUES
  ('Direction'), ('Commercial'), ('Technique'), ('Support')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Étapes du pipeline (position 1 = état initial par défaut)
INSERT INTO prospect_states (name, color, position, is_terminal, is_won) VALUES
  ('Nouveau',       '#3b82f6', 1, 0, 0),
  ('Qualifié',      '#8b5cf6', 2, 0, 0),
  ('Proposition',   '#f59e0b', 3, 0, 0),
  ('Négociation',   '#f97316', 4, 0, 0),
  ('Gagné',         '#22c55e', 5, 1, 1),
  ('Perdu',         '#ef4444', 6, 1, 0);

-- Catalogue de services WoilaTech
INSERT INTO woilatech_services (name, category, position, is_active) VALUES
  ('Développement Web',      'Développement', 1, 1),
  ('Application Mobile',     'Développement', 2, 1),
  ('Hébergement Cloud',      'Infrastructure', 3, 1),
  ('Maintenance & Support',  'Support', 4, 1),
  ('Conseil & Audit IT',     'Conseil', 5, 1),
  ('Formation',              'Conseil', 6, 1);
