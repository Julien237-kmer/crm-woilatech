# CRM WoilaTech — Frontend React

Interface utilisateur complète du CRM WoilaTech SARL.

## Installation & démarrage

```bash
# 1. Installer les dépendances
npm install

# 2. Configurer l'URL du backend
echo "REACT_APP_API_URL=http://localhost:5000/api" > .env

# 3. Lancer en développement
npm start

# 4. Build production
npm run build
```

## Pages & routes

| Route              | Page                    | Accès         |
|--------------------|-------------------------|---------------|
| `/login`           | Connexion               | Public        |
| `/dashboard`       | Tableau de bord + KPIs  | Tous          |
| `/clients`         | Liste clients/prospects | Tous          |
| `/clients/:id`     | Fiche client détaillée  | Tous          |
| `/kanban`          | Pipeline Kanban drag&drop | Tous        |
| `/tasks`           | Tâches & Rappels        | Tous          |
| `/reporting`       | Analytics & Reporting   | Manager/Admin |
| `/users`           | Gestion utilisateurs    | Admin seul    |
| `/logs`            | Journal d'audit         | Admin seul    |

## Architecture des fichiers

```
src/
├── api/index.js          → Toutes les calls HTTP (axios)
├── context/AuthContext.js → JWT + état de l'utilisateur
├── hooks/
│   └── useFetch.js       → Hook générique de chargement
├── components/
│   ├── ui/               → Button, Badge, Card, Modal, Spinner…
│   └── layout/           → AppLayout (sidebar+main), PrivateRoute
├── pages/
│   ├── Login.js          → Page de connexion
│   ├── Dashboard.js      → KPIs + graphiques
│   ├── Clients.js        → Liste + CRUD clients
│   ├── ClientDetail.js   → Fiche + timeline + interactions
│   ├── Kanban.js         → Pipeline drag & drop (@dnd-kit)
│   ├── Tasks.js          → Liste + CRUD tâches
│   └── Reporting.js      → Analytics complets (Recharts)
└── App.js                → Routage React Router v6
```

## Fonctionnalités clés

- **Authentification JWT** — token stocké dans localStorage, injecté automatiquement
- **Protection des routes** — par rôle (ADMIN / MANAGER / COMMERCIAL)
- **Kanban drag & drop** — déplacement de cartes avec mise à jour API immédiate
- **Lazy loading** — chaque page chargée à la demande (performance)
- **Gestion d'erreurs globale** — intercepteur axios, toasts automatiques
- **Pagination** — sur toutes les listes
- **Recherche & filtres** — multi-critères sur clients et tâches
- **Timeline chronologique** — interactions + changements de statut par client
