# CRM WoilaTech — Description du frontend

## Vue d'ensemble

Application web **CRM B2B** (React, single-page app) pour la gestion de prospects et clients d'une SARL technologique camerounaise. Interface en **français**, monnaie en **FCFA/XAF**. Ton **professionnel et épuré**, ambiance « premium tech » : fond blanc cassé chaud, cartes blanches arrondies, ombres douces, micro-animations (légère élévation au survol, fondus). Trois rôles utilisateurs (**ADMIN, MANAGER, COMMERCIAL**) qui conditionnent les écrans visibles.

## Structure globale (layout)

L'app est divisée en deux zones :

- **Barre latérale fixe à gauche** (240 px, fond presque noir `#141414`, texte clair) :
  - En haut : logo WoilaTech + nom de la marque.
  - Section **NAVIGATION** : Tableau de bord, Clients, Pipeline Kanban, Tâches, Interactions, Reporting. L'item actif est mis en surbrillance.
  - Section **ADMINISTRATION** (visible uniquement pour ADMIN) : Utilisateurs, Journal.
  - En bas : carte utilisateur avec **avatar à initiales** (ex. « AN »), nom complet, rôle, et bouton **Déconnexion**.
  - Bouton de **repli** (`‹` / `›`) pour réduire la sidebar en mode icônes.
- **Zone de contenu principale à droite**, sur fond clair, où s'affiche la page courante. Chaque page commence par un **en-tête** (`page-header`) : grand titre + sous-titre descriptif, souvent accompagné d'un bouton d'action à droite.

## Écran de connexion (`/login`)

Page centrée, fond blanc cassé. Une **carte blanche** isolée au centre contenant : le logo, le titre **« WoilaTech CRM »**, le sous-titre *« Connectez-vous à votre espace »*, un champ **Adresse e-mail** (placeholder `vous@woilatech.com`), un champ **Mot de passe** (`••••••••`), et un large bouton **« Se connecter »** vert foncé pleine largeur. Spinner pendant le chargement.

## Tableau de bord (`/dashboard`)

Page d'accueil après connexion. Titre **« Tableau de bord »**, sous-titre *« Vue globale de l'activité commerciale »*, date du jour en haut à droite.
- **Rangée de 4 cartes KPI** : *Prospects actifs* (avec variation « +X cette semaine »), *Taux de conversion* (%), *CA potentiel* (en FCFA, pondéré par probabilité), *Tâches aujourd'hui*. Valeurs en gros chiffres colorés.
- **Grille de graphiques** : courbe **« Nouveaux prospects — 12 semaines »**, histogramme **« Répartition par étape Kanban »** (barres colorées par étape), et un bloc **« Sources des prospects »** (camembert/répartition).

## Clients & Prospects (`/clients`)

Titre **« Clients & Prospects »**, compteur d'enregistrements, bouton de création. Barre de **recherche** (« Nom, email, entreprise… ») et **onglets de filtre par type** (Prospect / Client actif / Inactif). En dessous, un **tableau** de fiches (lignes espacées, coins arrondis, surbrillance au survol).
La **création/édition** se fait dans une **modale** : prénom, nom, email, téléphone, type, source (Formulaire, Appel entrant, Recommandation, Réseaux sociaux, Autre), entreprise/secteur/taille/poste (si entreprise), valeur estimée (XAF), probabilité, notes.

## Fiche client (`/clients/:id`)

En-tête avec nom du client, entreprise (ou « Particulier ») et un **badge d'état** coloré (couleur dynamique selon l'étape du pipeline). Contenu en colonnes :
- **Informations** : email, téléphone, entreprise, secteur, taille, poste, source, commercial assigné (lignes label/valeur).
- **Opportunité** : valeur estimée et probabilité.
- **Tâches** liées (mini-liste).
- **Timeline / Interactions** : historique chronologique (interactions + changements de statut), avec état vide illustré (« Aucune interaction enregistrée »). Bouton pour **ajouter une interaction** (modale : type, durée, objet, contenu).

## Pipeline Kanban (`/kanban`)

Titre **« Pipeline de vente »**, sous-titre *« Glissez-déposez les prospects entre les étapes »*, chip indiquant le nombre de prospects actifs. **Tableau Kanban** en colonnes (une par étape : Nouveau, Qualifié, Proposition, Négociation, Gagné, Perdu), chaque colonne ayant une **pastille colorée**, un titre et un compteur. Les prospects sont des **cartes déplaçables** (drag-and-drop) affichant : avatar à initiales, nom, entreprise, valeur, **barre de probabilité** remplie en %, et commercial assigné.

## Tâches & Rappels (`/tasks`)

Titre **« Tâches & Rappels »**, sous-titre avec total et nombre « aujourd'hui ». **Onglets de filtre** par statut (En attente, En cours, Terminée, Annulée) et par priorité. **Tableau** de tâches. Création en modale (titre, description, priorité, statut, échéance, rappel).

## Reporting & Analytics (`/reporting`) — *ADMIN / MANAGER uniquement*

Titre **« Reporting & Analytics »**. **Rangée de cartes KPI** colorées, puis **graphiques pleine largeur**, une **liste valeur par état**, un **tableau des sources**, et un tableau **« Performance par commercial »** (colonnes : Commercial, Total prospects, Gagnés, Taux conversion, CA généré, barre de progression).

## Gestion des utilisateurs (`/users`) — *ADMIN uniquement*

Titre **« Gestion des utilisateurs »**, compteur de comptes. **Rangée de cartes statistiques** (icônes colorées). **Tableau** des comptes avec actions (créer, éditer, réinitialiser mot de passe, activer/désactiver). Le **détail utilisateur** montre des stats (clients assignés, tâches ouvertes, dernière connexion) et le **journal des dernières actions**.

## Composants transverses

Boutons (primaire dégradé / secondaire / fantôme), **badges** pilule colorés, **cartes** arrondies, **champs de formulaire** avec halo de focus, **modales** animées (fade + scale), **tableaux** à lignes flottantes, **spinners**, et **états vides** avec icône emoji + message centré. Notifications **toast** en haut à droite.
