# TaskFlow — Gestion de tickets collaborative

Application inspirée de Trello. Stack : MongoDB, Express, React, Node.js.

## Installation
1. Cloner le dépôt
2. Backend : `cd backend && npm install && cp .env.example .env && npm run dev`
3. Frontend : `cd frontend && npm install && npm run dev`

## Configuration de sécurité

Le backend demande un `JWT_SECRET` d'au moins 32 octets dans `backend/.env`. Générer une clé locale avec :

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Remplacer la valeur d'exemple par cette clé et garder le fichier `.env` hors de Git.

## Tableau de bord

Le tableau Kanban affiche les tickets du projet sélectionné dans quatre colonnes : `todo`, `in_progress`, `review` et `done`. Pour déplacer un ticket, faites-le glisser vers une autre colonne ou choisissez son statut dans la carte.

L'interface propose aussi l'inscription, la connexion, la récupération du mot de passe, la gestion des projets et des tickets, ainsi que les commentaires associés aux tickets. Les routes publiques du frontend sont `/login`, `/register`, `/forgot-password` et `/reset-password`.

## API des tickets

Les routes de tickets demandent un jeton JWT dans l'en-tête `Authorization: Bearer <jeton>`.
Seuls les membres du projet peuvent créer ou consulter ses tickets.

### Créer un ticket

`POST /api/projects/:projectId/tickets`

```json
{
  "title": "Préparer la démonstration",
  "description": "Rassembler les captures d'écran",
  "estimatedDate": "2027-01-20"
}
```

Le projet vient de l'URL et le créateur du jeton. Le statut initial est `todo`.

### Lister les tickets d'un projet

`GET /api/projects/:projectId/tickets`

La réponse contient les tickets du projet, du plus récent au plus ancien, avec le créateur et les personnes assignées.

### Modifier un ticket

`PATCH /api/projects/:projectId/tickets/:ticketId`

Les champs modifiables sont `title`, `description`, `estimatedDate`, `status` et `assignees`. Pour retirer une date estimée, envoyer `null`. Chaque personne affectée doit être membre du projet.

Les statuts disponibles sont `todo`, `in_progress`, `review` et `done`.

```json
{
  "status": "in_progress",
  "assignees": ["64a1b2c3d4e5f67890123456", "64a1b2c3d4e5f67890123457"]
}
```

Envoyer `assignees: []` retire toutes les affectations. Une mise à jour peut aussi mettre `estimatedDate` à `null` pour effacer la date.

### Supprimer un ticket

`DELETE /api/projects/:projectId/tickets/:ticketId`

Le créateur du ticket ou un administrateur du projet peut le supprimer. Les commentaires liés au ticket sont supprimés avec lui.

## API des commentaires

Toutes les routes de commentaires demandent un jeton JWT et l'utilisateur doit être membre du projet associé au ticket.

- `GET /api/projects/:projectId/tickets/:ticketId/comments` — lister les commentaires, du plus ancien au plus récent.
- `POST /api/projects/:projectId/tickets/:ticketId/comments` — ajouter un commentaire avec `{ "content": "..." }`.
- `PATCH /api/projects/:projectId/tickets/:ticketId/comments/:commentId` — modifier le contenu; seul son auteur peut le faire.
- `DELETE /api/projects/:projectId/tickets/:ticketId/comments/:commentId` — supprimer le commentaire; seul son auteur peut le faire.

## Tests fonctionnels

Les tests d'intégration utilisent MongoDB et les valeurs de `backend/.env`. Ils créent des comptes et un projet de test temporaires, puis suppriment ces données à la fin.

```bash
cd backend
npm test
```

La suite couvre l'authentification, la validation des entrées, les permissions des projets, ainsi que les opérations CRUD sur les projets, les tickets et les commentaires.
