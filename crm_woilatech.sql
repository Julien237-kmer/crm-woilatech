-- crm_woilatech.sql
-- Schéma reconstruit à partir des requêtes du backend (12 tables)
-- Encodage : utf8mb4 / InnoDB
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ── Rôles ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS roles (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(50)  NOT NULL UNIQUE,
  description VARCHAR(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── Départements ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS departments (
  id   INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── Utilisateurs ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id                  INT AUTO_INCREMENT PRIMARY KEY,
  role_id             INT NOT NULL,
  department_id       INT DEFAULT NULL,
  first_name          VARCHAR(100) NOT NULL,
  last_name           VARCHAR(100) NOT NULL,
  email               VARCHAR(190) NOT NULL UNIQUE,
  phone               VARCHAR(40)  DEFAULT NULL,
  password_hash       VARCHAR(255) NOT NULL,
  is_active           TINYINT(1)   NOT NULL DEFAULT 1,
  last_login          DATETIME     DEFAULT NULL,
  password_changed_at DATETIME     DEFAULT NULL,
  created_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id),
  CONSTRAINT fk_users_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── États du pipeline (Kanban) ────────────────────────────────
CREATE TABLE IF NOT EXISTS prospect_states (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(80)  NOT NULL,
  color       VARCHAR(20)  DEFAULT '#999999',
  position    INT          NOT NULL DEFAULT 0,
  is_terminal TINYINT(1)   NOT NULL DEFAULT 0,
  is_won      TINYINT(1)   NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── Clients / Prospects ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS clients (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  assigned_to      INT DEFAULT NULL,
  current_state_id INT DEFAULT NULL,
  client_type      ENUM('PROSPECT','ACTIF','INACTIF') NOT NULL DEFAULT 'PROSPECT',
  first_name       VARCHAR(100) NOT NULL,
  last_name        VARCHAR(100) NOT NULL,
  email            VARCHAR(190) DEFAULT NULL,
  phone            VARCHAR(40)  DEFAULT NULL,
  company          VARCHAR(190) DEFAULT NULL,
  company_sector   VARCHAR(120) DEFAULT NULL,
  company_size     VARCHAR(60)  DEFAULT NULL,
  position_title   VARCHAR(120) DEFAULT NULL,
  source           VARCHAR(60)  DEFAULT 'AUTRE',
  estimated_value  DECIMAL(14,2) DEFAULT 0,
  probability      INT          DEFAULT 0,
  notes            TEXT         DEFAULT NULL,
  created_by       INT DEFAULT NULL,
  created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_clients_assigned FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_clients_state    FOREIGN KEY (current_state_id) REFERENCES prospect_states(id) ON DELETE SET NULL,
  CONSTRAINT fk_clients_creator  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── Interactions ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS interactions (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  client_id         INT NOT NULL,
  user_id           INT NOT NULL,
  type              ENUM('APPEL','EMAIL','REUNION','NOTE','AUTRE') NOT NULL DEFAULT 'AUTRE',
  direction         ENUM('ENTRANT','SORTANT') NOT NULL DEFAULT 'SORTANT',
  subject           VARCHAR(190) DEFAULT NULL,
  content           TEXT         NOT NULL,
  duration_minutes  INT          DEFAULT NULL,
  follow_up_required TINYINT(1)  NOT NULL DEFAULT 0,
  occurred_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_inter_client FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE,
  CONSTRAINT fk_inter_user   FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── Tâches ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tasks (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  client_id    INT DEFAULT NULL,
  assigned_to  INT NOT NULL,
  created_by   INT DEFAULT NULL,
  title        VARCHAR(190) NOT NULL,
  description  TEXT         DEFAULT NULL,
  priority     ENUM('HAUTE','NORMALE','BASSE') NOT NULL DEFAULT 'NORMALE',
  status       ENUM('EN_ATTENTE','EN_COURS','TERMINEE','ANNULEE') NOT NULL DEFAULT 'EN_ATTENTE',
  due_date     DATETIME     DEFAULT NULL,
  reminder_at  DATETIME     DEFAULT NULL,
  completed_at DATETIME     DEFAULT NULL,
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_tasks_client   FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE SET NULL,
  CONSTRAINT fk_tasks_assigned FOREIGN KEY (assigned_to) REFERENCES users(id),
  CONSTRAINT fk_tasks_creator  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── Historique des statuts ────────────────────────────────────
CREATE TABLE IF NOT EXISTS status_history (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  client_id     INT NOT NULL,
  from_state_id INT DEFAULT NULL,
  to_state_id   INT NOT NULL,
  changed_by    INT DEFAULT NULL,
  reason        VARCHAR(255) DEFAULT NULL,
  changed_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_sh_client FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE,
  CONSTRAINT fk_sh_from   FOREIGN KEY (from_state_id) REFERENCES prospect_states(id) ON DELETE SET NULL,
  CONSTRAINT fk_sh_to     FOREIGN KEY (to_state_id) REFERENCES prospect_states(id),
  CONSTRAINT fk_sh_user   FOREIGN KEY (changed_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── Journal d'audit ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS action_logs (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT DEFAULT NULL,
  entity_type VARCHAR(60)  DEFAULT NULL,
  entity_id   INT          DEFAULT NULL,
  action      VARCHAR(60)  DEFAULT NULL,
  new_value   LONGTEXT     DEFAULT NULL,
  ip_address  VARCHAR(60)  DEFAULT NULL,
  user_agent  VARCHAR(255) DEFAULT NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_log_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── Notifications ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT NOT NULL,
  task_id    INT DEFAULT NULL,
  type       VARCHAR(60)  NOT NULL,
  title      VARCHAR(190) DEFAULT NULL,
  message    TEXT         DEFAULT NULL,
  is_read    TINYINT(1)   NOT NULL DEFAULT 0,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_notif_task FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── Catalogue de services WoilaTech ───────────────────────────
CREATE TABLE IF NOT EXISTS woilatech_services (
  id        INT AUTO_INCREMENT PRIMARY KEY,
  name      VARCHAR(120) NOT NULL,
  category  VARCHAR(80)  DEFAULT NULL,
  position  INT          NOT NULL DEFAULT 0,
  is_active TINYINT(1)   NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── Services souscrits par client (N..N) ──────────────────────
CREATE TABLE IF NOT EXISTS client_services (
  client_id  INT NOT NULL,
  service_id INT NOT NULL,
  notes      VARCHAR(255) DEFAULT NULL,
  PRIMARY KEY (client_id, service_id),
  CONSTRAINT fk_cs_client  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE,
  CONSTRAINT fk_cs_service FOREIGN KEY (service_id) REFERENCES woilatech_services(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── Pièces jointes (devis, contrats, docs) ───────────────────
CREATE TABLE IF NOT EXISTS attachments (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  client_id     INT NOT NULL,
  uploaded_by   INT DEFAULT NULL,
  file_name     VARCHAR(255) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  mime_type     VARCHAR(120) DEFAULT NULL,
  size_bytes    INT DEFAULT 0,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_att_client FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE,
  CONSTRAINT fk_att_user   FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET FOREIGN_KEY_CHECKS = 1;
