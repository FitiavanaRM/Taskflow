# TaskFlow — Gestion de tickets collaborative

Application inspirée de Trello. Stack : MongoDB, Express, React, Node.js.

## Installation
1. Cloner le dépôt
2. Backend : `cd backend && npm install && cp .env.example .env && npm run dev`
3. Frontend : `cd frontend && npm install && npm run dev`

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
