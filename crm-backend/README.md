# CRM WoilaTech SARL

> **Système de Gestion de la Relation Client** — Conçu et développé dans le cadre d'un stage à WoilaTech SARL.
> Stack : Node.js · Express · MySQL · React · JWT

---

## Table des matières

1. [Présentation du projet](#1-présentation-du-projet)
2. [Fonctionnalités par module](#2-fonctionnalités-par-module)
3. [Architecture technique](#3-architecture-technique)
4. [Structure des fichiers](#4-structure-des-fichiers)
5. [Base de données](#5-base-de-données)
6. [Installation & démarrage](#6-installation--démarrage)
7. [Variables d'environnement](#7-variables-denvironnement)
8. [API — Endpoints](#8-api--endpoints)
9. [Rôles & permissions](#9-rôles--permissions)
10. [Exports PDF & Excel](#10-exports-pdf--excel)
11. [Données de démonstration](#11-données-de-démonstration)
12. [Sécurité](#12-sécurité)
13. [Scripts disponibles](#13-scripts-disponibles)
14. [Dépendances](#14-dépendances)

---

## 1. Présentation du projet

WoilaTech SARL est une entreprise camerounaise spécialisée dans la transformation digitale des PME. Face à une gestion des prospects dispersée entre emails, WhatsApp et tableaux Excel, l'entreprise avait besoin d'un outil centralisé pour :

- Ne plus perdre de prospects en cours de traitement
- Visualiser en temps réel où en est chaque dossier commercial
- Automatiser les rappels et le suivi des tâches
- Produire des statistiques de performance fiables

Ce CRM a été conçu sur mesure pour répondre à ces besoins, en s'appuyant sur le parcours prospect réel de WoilaTech qui comprend 11 étapes impliquant plusieurs services internes (Tech & Produit, Communication, Business, Formation, Stratégie).

**Résumé en une phrase :**
> "On construit un outil sur mesure pour que WoilaTech ne perde plus jamais un prospect et sache exactement où en est chaque dossier, avec un tableau Kanban visuel, des rappels automatiques et des statistiques de performance."

---

## 2. Fonctionnalités par module

### Module 1 — Gestion des Contacts & Clients

- Fiche client complète : nom, prénom, email, téléphone, entreprise, secteur, taille, poste
- Catégorisation : **PROSPECT** / **CLIENT ACTIF** / **INACTIF**
- Champs métier : source d'acquisition, valeur estimée (XAF), probabilité de conversion (%)
- Calcul automatique du **CA pondéré** (valeur × probabilité / 100)
- Recherche full-text + filtres combinables par type et étape
- Pagination côté serveur
- Export **PDF** et **Excel**

### Module 2 — Pipeline de vente (Kanban)

- Tableau Kanban : **Nouveau → Contacté → Négociation → Gagné → Perdu**
- **Drag & drop** avec `@dnd-kit` — mise à jour optimiste (rollback si erreur API)
- Chaque déplacement enregistré dans `status_history` avec auteur, date, raison
- Probabilité et valeur estimée visibles sur chaque carte
- Couleurs de colonnes configurables en base de données

### Module 3 — Gestion des Tâches & Rappels

- Tâches liées à un client ou indépendantes (internes)
- Priorités : **HAUTE** / **NORMALE** / **BASSE**
- Filtre rapide **"Aujourd'hui"** — tableau de bord quotidien
- Indicateurs visuels : retard (rouge), aujourd'hui (orange)
- Création automatique d'une tâche si une interaction nécessite un suivi
- Champ `completed_at` enregistré automatiquement à la complétion
- Export **PDF** et **Excel**

### Module 4 — Historique des Interactions

- Types : **Appel**, **Email**, **Réunion**, **Note**, **Autre**
- Direction : **Entrant** / **Sortant** + durée en minutes
- Option "Nécessite un suivi" → tâche créée automatiquement
- Timeline chronologique unifiée (interactions + changements de statut)
- Table `interaction_attachments` pour les pièces jointes

### Module 5 — Reporting & Tableaux de bord

- KPIs : Prospects actifs, Nouveaux/semaine, Taux de conversion, CA pondéré, Tâches du jour
- Graphique de tendance sur 12 semaines (Line chart)
- Répartition par étape Kanban (Bar chart)
- Sources d'acquisition (Pie chart donut)
- Performance par commercial avec classement
- Export **PDF** (4 tableaux) et **Excel** (5 feuilles)

### Module 6 — Gestion des Utilisateurs & Rôles

- 3 rôles : **ADMIN** / **MANAGER** / **COMMERCIAL**
- CRUD complet des comptes utilisateurs
- Activation / désactivation sans suppression
- Réinitialisation forcée du mot de passe par l'admin
- Journal d'actions par utilisateur (IP, navigateur, avant/après)
- Protection : impossible de se supprimer ou désactiver soi-même

---

## 3. Architecture technique

```
┌─────────────────────────────────────────────────────────┐
│                    NAVIGATEUR                           │
│         React 18 · React Router v6 · Recharts          │
│         @dnd-kit · axios · date-fns · jsPDF · xlsx     │
└──────────────────────┬──────────────────────────────────┘
                       │  REST API — JSON
                       │  Authorization: Bearer <JWT>
┌──────────────────────▼──────────────────────────────────┐
│              Node.js 18 + Express 4                     │
│                                                         │
│   Route → Controller → Service → Base de données       │
│                                                         │
│   Middlewares : verifyToken · requireRole               │
│                auditLog · errorHandler                  │
│                rateLimit · helmet · cors                │
└──────────────────────────────────────┬──────────────────┘
                                       │  mysql2/promise
┌──────────────────────────────────────▼──────────────────┐
│                   MySQL 8.0                             │
│          11 tables · Pool de connexions (x10)          │
└─────────────────────────────────────────────────────────┘
```

**Principe des 4 couches :**

| Couche | Responsabilité |
|---|---|
| **Route** | URL, middlewares (auth, validation, audit) |
| **Controller** | Reçoit `req`, appelle le service, renvoie `res` |
| **Service** | Logique métier + requêtes SQL |
| **BDD** | Stockage + intégrité référentielle |

---

## 4. Structure des fichiers

```
crm-woilatech/
│
├── crm-backend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── app.js                    ← Point d'entrée Express
│       ├── config/
│       │   ├── database.js           ← Pool MySQL
│       │   └── logger.js             ← Winston
│       ├── controllers/
│       │   ├── authController.js
│       │   ├── clientController.js
│       │   └── userController.js
│       ├── middleware/
│       │   ├── auth.js               ← verifyToken + requireRole
│       │   ├── auditLog.js           ← Journal automatique
│       │   └── errorHandler.js       ← AppError + asyncHandler
│       ├── routes/
│       │   ├── auth.js               ← /api/auth/*
│       │   ├── clients.js            ← /api/clients/*
│       │   ├── interactions.js       ← /api/interactions/*
│       │   ├── reporting.js          ← /api/reporting/*
│       │   ├── tasks.js              ← /api/tasks/*
│       │   └── users.js              ← /api/users/* (ADMIN)
│       ├── services/
│       │   ├── authService.js
│       │   ├── clientService.js
│       │   ├── reportingService.js
│       │   ├── taskService.js
│       │   └── userService.js
│       └── validators/
│           └── index.js
│
├── crm-frontend/
│   └── src/
│       ├── App.js                    ← Routage + lazy loading
│       ├── api/index.js              ← Toutes les calls axios
│       ├── context/AuthContext.js    ← JWT global
│       ├── hooks/useFetch.js         ← useFetch + usePaginatedFetch
│       ├── components/
│       │   ├── layout/AppLayout.js   ← Sidebar + navigation
│       │   ├── layout/PrivateRoute.js
│       │   └── ui/                   ← Button, Badge, Card, Modal...
│       ├── pages/
│       │   ├── Login.js
│       │   ├── Dashboard.js
│       │   ├── Clients.js
│       │   ├── ClientDetail.js
│       │   ├── Kanban.js
│       │   ├── Tasks.js
│       │   ├── Reporting.js
│       │   └── Users.js
│       └── utils/
│           └── exportService.js      ← jsPDF + SheetJS (lazy CDN)
│
├── crm_woilatech.sql                 ← Schéma BDD (11 tables)
└── seed.sql                          ← Données de démonstration
```

---

## 5. Base de données

### Tables

| Table | Rôle | Lignes démo |
|---|---|---|
| `departments` | Services internes WoilaTech | 5 |
| `roles` | ADMIN / MANAGER / COMMERCIAL | 3 |
| `users` | Comptes collaborateurs | 7 |
| `prospect_states` | Étapes Kanban | 5 |
| `clients` | Prospects et clients | 16 |
| `status_history` | Mouvements Kanban tracés | 23 |
| `interactions` | Appels, emails, réunions, notes | 18 |
| `interaction_attachments` | Pièces jointes | — |
| `tasks` | Tâches et rappels | 12 |
| `notifications` | Notifications in-app | 7 |
| `action_logs` | Journal d'audit (BIGINT) | 8 |

### Décisions de conception

- `first_name` / `last_name` séparés sur toutes les tables (tri, salutations)
- `action_logs.id` en **BIGINT** (volume élevé prévisible)
- **Pas de FK** sur `action_logs.user_id` (logs survivent aux suppressions)
- `prospect_states.position` définit l'ordre d'affichage Kanban
- `prospect_states.is_won` permet les stats de conversion sans hardcoder les noms
- `clients.estimated_value × probability / 100` = CA pondéré

---

## 6. Installation & démarrage

### Prérequis

- Node.js 18+ et npm 9+
- MySQL 8.0+

### Base de données

```bash
# 1. Créer la base
mysql -u root -p -e "CREATE DATABASE crm_woilatech CHARACTER SET utf8mb4;"

# 2. Créer les tables
mysql -u root -p crm_woilatech < crm_woilatech.sql

# 3. Injecter les données de démo (optionnel)
mysql -u root -p crm_woilatech < seed.sql
```

### Backend

```bash
cd crm-backend
npm install
cp .env.example .env
# Éditer .env avec vos valeurs

npm run dev    # Développement
npm start      # Production
```

Serveur : **http://localhost:5000**

### Frontend

```bash
cd crm-frontend
npm install
echo "REACT_APP_API_URL=http://localhost:5000/api" > .env
npm start      # Développement
npm run build  # Production
```

Interface : **http://localhost:3000**

### Premier compte Admin (sans seed.sql)

```bash
cd crm-backend
node scripts/createAdmin.js
```

---

## 7. Variables d'environnement

### Backend — `.env`

```env
NODE_ENV=development
PORT=5000

DB_HOST=localhost
DB_PORT=3306
DB_NAME=crm_woilatech
DB_USER=root
DB_PASSWORD=votre_mot_de_passe

JWT_SECRET=cle_aleatoire_64_octets_minimum
JWT_EXPIRES_IN=7d

LOG_LEVEL=info
```

Générer `JWT_SECRET` :
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### Frontend — `.env`

```env
REACT_APP_API_URL=http://localhost:5000/api
```

---

## 8. API — Endpoints

Toutes les routes (sauf login) nécessitent :
```
Authorization: Bearer <token_jwt>
```

### Auth

| Méthode | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/login` | Connexion → retourne JWT |
| `GET` | `/api/auth/me` | Profil connecté |
| `PUT` | `/api/auth/change-password` | Changer son mot de passe |

### Clients

| Méthode | Endpoint | Rôle min. |
|---|---|---|
| `GET` | `/api/clients?page=1&limit=20&search=&type=` | COMMERCIAL |
| `GET` | `/api/clients/:id` | COMMERCIAL |
| `GET` | `/api/clients/:id/timeline` | COMMERCIAL |
| `POST` | `/api/clients` | COMMERCIAL |
| `PUT` | `/api/clients/:id` | COMMERCIAL |
| `DELETE` | `/api/clients/:id` | MANAGER |

### Tâches

| Méthode | Endpoint | Rôle min. |
|---|---|---|
| `GET` | `/api/tasks?status=&priority=&today=true` | COMMERCIAL |
| `POST` | `/api/tasks` | COMMERCIAL |
| `PUT` | `/api/tasks/:id` | COMMERCIAL |
| `DELETE` | `/api/tasks/:id` | COMMERCIAL |

### Interactions

| Méthode | Endpoint | Description |
|---|---|---|
| `GET` | `/api/interactions/client/:id` | Interactions d'un client |
| `POST` | `/api/interactions` | Créer une interaction |

### Reporting *(Manager+)*

| Méthode | Endpoint | Description |
|---|---|---|
| `GET` | `/api/reporting/dashboard` | KPIs principaux |
| `GET` | `/api/reporting/by-state` | Par étape Kanban |
| `GET` | `/api/reporting/weekly-trend` | Tendance 12 semaines |
| `GET` | `/api/reporting/by-commercial` | Performance commerciaux |
| `GET` | `/api/reporting/sources` | Sources d'acquisition |

### Utilisateurs *(Admin uniquement)*

| Méthode | Endpoint | Description |
|---|---|---|
| `GET` | `/api/users` | Liste paginée |
| `GET` | `/api/users/stats` | KPIs globaux |
| `GET` | `/api/users/:id/logs` | Journal d'actions |
| `POST` | `/api/users` | Créer un compte |
| `PUT` | `/api/users/:id` | Modifier |
| `PATCH` | `/api/users/:id/toggle-active` | Activer / Désactiver |
| `PATCH` | `/api/users/:id/reset-password` | Réinitialiser mot de passe |
| `DELETE` | `/api/users/:id` | Supprimer |

### Codes HTTP

| Code | Signification |
|---|---|
| `200` | Succès |
| `201` | Ressource créée |
| `400` | Données invalides |
| `401` | Non authentifié |
| `403` | Accès refusé |
| `404` | Introuvable |
| `409` | Conflit (email déjà utilisé) |
| `429` | Trop de requêtes |
| `500` | Erreur serveur |

---

## 9. Rôles & permissions

| Fonctionnalité | COMMERCIAL | MANAGER | ADMIN |
|---|:---:|:---:|:---:|
| Voir ses clients | ✅ | ✅ | ✅ |
| Voir tous les clients | ❌ | ✅ | ✅ |
| Créer / modifier un client | ✅ | ✅ | ✅ |
| Supprimer un client | ❌ | ✅ | ✅ |
| Kanban — déplacer une carte | ✅ | ✅ | ✅ |
| Kanban — assigner à un commercial | ❌ | ✅ | ✅ |
| Créer / modifier ses tâches | ✅ | ✅ | ✅ |
| Voir les tâches des autres | ❌ | ✅ | ✅ |
| Enregistrer des interactions | ✅ | ✅ | ✅ |
| Dashboard KPIs | ✅ | ✅ | ✅ |
| Reporting complet | ❌ | ✅ | ✅ |
| Gérer les utilisateurs | ❌ | ❌ | ✅ |
| Journal d'audit | ❌ | ❌ | ✅ |
| Réinitialiser un mot de passe | ❌ | ❌ | ✅ |

---

## 10. Exports PDF & Excel

Chargement **lazy depuis CDN** — aucun impact sur le bundle React initial.

| Page | PDF | Excel |
|---|---|---|
| Clients | A4 paysage, colonnes colorées par type | 2 feuilles : liste + résumé par type |
| Tâches | A4 paysage, priorités colorées | 1 feuille complète |
| Reporting | 4 tableaux : KPIs + Pipeline + Commerciaux + Sources | 5 feuilles + tendance hebdo |

Chaque PDF inclut : en-tête WoilaTech avec date, pied de page numéroté, mention confidentielle.

---

## 11. Données de démonstration

### Comptes de connexion

| Email | Rôle | Mot de passe |
|---|---|---|
| `armel.nkoulou@woilatech.com` | ADMIN | `WoilaTech2024!` |
| `sylvie.mbarga@woilatech.com` | MANAGER | `WoilaTech2024!` |
| `jb.fouda@woilatech.com` | COMMERCIAL | `WoilaTech2024!` |
| `diane.tchounga@woilatech.com` | COMMERCIAL | `WoilaTech2024!` |

> ⚠️ Changez tous les mots de passe avant mise en production.

### Données injectées

- **16 clients** répartis sur les 5 étapes du Kanban
- **18 interactions** avec contenu réaliste
- **23 mouvements Kanban** tracés dans status_history
- **12 tâches** dont 3 urgentes du jour
- **7 notifications** dont 3 non lues

---

## 12. Sécurité

### JWT

- Tokens signés avec clé secrète 64 octets minimum
- Vérification du token + compte actif à chaque requête
- Expiration configurable (défaut 7 jours)
- Redirect `/login` automatique côté frontend sur 401

### Mots de passe

- Hashage `bcryptjs` coût **12** (résistant brute-force)
- Jamais stockés ou transmis en clair
- Message identique si email inconnu ou mot de passe faux (anti-énumération)

### Rate Limiting

- **100 req / 15 min** par IP sur l'API
- **10 req / 15 min** par IP sur `/api/auth/login`

### Headers

- `helmet` : X-Frame-Options, CSP, HSTS, X-Content-Type-Options...

### Audit Log

- Chaque action CREATE / UPDATE / DELETE enregistrée automatiquement
- IP + navigateur + valeurs avant/après en JSON
- Logs permanents (survivent aux suppressions d'utilisateurs)

### Validation

- Toutes les entrées validées avec `express-validator` avant les services
- Règles centralisées dans `src/validators/index.js`

---

## 13. Scripts disponibles

### Backend

```bash
npm run dev                    # Développement (nodemon)
npm start                      # Production
npm test                       # Tests Jest + Supertest
node scripts/createAdmin.js    # Créer le premier Admin
```

### Frontend

```bash
npm start                      # Développement
npm run build                  # Build production
```

### Base de données

```bash
# Réinitialiser complètement (⚠️ efface toutes les données)
mysql -u root -p -e "DROP DATABASE crm_woilatech; CREATE DATABASE crm_woilatech CHARACTER SET utf8mb4;"
mysql -u root -p crm_woilatech < crm_woilatech.sql
mysql -u root -p crm_woilatech < seed.sql
```

---

## 14. Dépendances

### Backend

| Package | Rôle |
|---|---|
| `express` | Framework HTTP |
| `mysql2` | Driver MySQL (Promises) |
| `jsonwebtoken` | JWT |
| `bcryptjs` | Hashage mots de passe |
| `express-validator` | Validation des entrées |
| `express-rate-limit` | Anti brute-force |
| `helmet` | Headers HTTP sécurisés |
| `cors` | Cross-Origin |
| `morgan` | Logs HTTP |
| `winston` | Logger structuré |
| `compression` | Gzip |
| `dotenv` | Variables d'environnement |

### Frontend

| Package | Rôle |
|---|---|
| `react` + `react-dom` | Framework UI |
| `react-router-dom` | Routage SPA |
| `axios` | Client HTTP |
| `recharts` | Graphiques |
| `@dnd-kit/core` + `sortable` | Drag & drop Kanban |
| `react-hot-toast` | Notifications |
| `date-fns` | Dates |

### CDN (lazy — pas dans le bundle)

| Librairie | Usage |
|---|---|
| `jsPDF 2.5.1` | Export PDF |
| `jsPDF-AutoTable 3.8.2` | Tableaux PDF |
| `SheetJS / xlsx 0.18.5` | Export Excel |

---

## Auteur

Projet développé par **[Votre Nom]** dans le cadre d'un stage à **WoilaTech SARL**.

Encadrant : *[Nom de l'encadrant]* · Période : *[Dates du stage]*

---

*WoilaTech SARL — Document interne confidentiel*
