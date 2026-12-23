// Executer avec un super-utilisateur, jamais avec les identifiants de l'application.
// Les mots de passe sont saisis interactivement via passwordPrompt().
const adminDb = db.getSiblingDB('admin');
const ticketDb = db.getSiblingDB('uaz_tickets');

if (!ticketDb.getRole('uaz_tableau_read')) {
  ticketDb.runCommand({
    createRole: 'uaz_tableau_read',
    privileges: [
      { resource: { db: 'uaz_tickets', collection: 'projects' }, actions: ['find'] },
      { resource: { db: 'uaz_tickets', collection: 'tickets' }, actions: ['find'] },
      { resource: { db: 'uaz_tickets', collection: 'comments' }, actions: ['find'] },
    ],
    roles: [],
  });
}

if (!adminDb.getUser('app_tickets')) {
  adminDb.runCommand({
    createUser: 'app_tickets',
    pwd: passwordPrompt(),
    roles: [{ role: 'readWrite', db: 'uaz_tickets' }],
  });
}

if (!adminDb.getUser('tableau_de_bord')) {
  adminDb.runCommand({
    createUser: 'tableau_de_bord',
    pwd: passwordPrompt(),
    roles: [{ role: 'uaz_tableau_read', db: 'uaz_tickets' }],
  });
}

print('Comptes app_tickets (readWrite) et tableau_de_bord (read) verifies.');
