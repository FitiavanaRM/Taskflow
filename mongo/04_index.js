// Execution dans mongosh
const db = db.getSiblingDB('uaz_tickets');

db.tickets.createIndex({ project: 1, status: 1, createdAt: -1 });
db.tickets.createIndex({ estimatedDate: 1, status: 1 });
db.tickets.createIndex({ assignees: 1, status: 1 });
db.comments.createIndex({ ticket: 1, createdAt: 1 });
db.projects.createIndex({ owner: 1, updatedAt: -1 });
db.projects.createIndex({ 'members.user': 1, updatedAt: -1 });
db.users.createIndex({ email: 1 }, { unique: true });
db.tickets.createIndex({ title: 'text', description: 'text' });
db.resetTokens.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });

print('Indexes MongoDB crees.');
