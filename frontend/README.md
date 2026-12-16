# TaskFlow — Frontend

Interface React et Vite pour l'application TaskFlow.

## Lancer l'interface

Depuis ce dossier :

```bash
npm install
npm run dev
```

Vite transmet les requêtes `/api` au backend sur le port 5000.

## Écrans disponibles

- `/login` : connexion
- `/register` : création de compte
- `/forgot-password` et `/reset-password` : récupération du mot de passe
- `/` : sélection et gestion des projets, tableau Kanban, tickets et commentaires

La session est vérifiée auprès de l'API au chargement de l'application. Les actions protégées utilisent le jeton JWT de la session.

## Vérifications

```bash
npm run build
npm run lint
```
