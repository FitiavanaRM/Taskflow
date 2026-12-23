// Execution dans mongosh: load("mongo/01_creation.js")
const db = db.getSiblingDB('uaz_tickets');

function createValidatedCollection(name, schema) {
  if (!db.getCollectionNames().includes(name)) {
    db.createCollection(name, {
      validator: { $jsonSchema: schema },
      validationLevel: 'strict',
      validationAction: 'error',
    });
  } else {
    db.runCommand({
      collMod: name,
      validator: { $jsonSchema: schema },
      validationLevel: 'strict',
      validationAction: 'error',
    });
  }
}

createValidatedCollection('users', {
  bsonType: 'object',
  required: ['firstName', 'lastName', 'email', 'password'],
  properties: {
    firstName: { bsonType: 'string', minLength: 1, maxLength: 80 },
    lastName: { bsonType: 'string', minLength: 1, maxLength: 80 },
    phone: { bsonType: 'string', pattern: '^$|^[+]?[0-9 ()-]{6,30}$' },
    email: { bsonType: 'string', pattern: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$' },
    password: { bsonType: 'string', minLength: 1 },
  },
});

createValidatedCollection('projects', {
  bsonType: 'object',
  required: ['name', 'status', 'owner', 'members'],
  properties: {
    name: { bsonType: 'string', minLength: 1, maxLength: 120 },
    description: { bsonType: 'string', maxLength: 2000 },
    status: { enum: ['active', 'completed', 'archived'] },
    owner: { bsonType: 'objectId' },
    members: {
      bsonType: 'array',
      items: {
        bsonType: 'object',
        required: ['user', 'role'],
        properties: {
          user: { bsonType: 'objectId' },
          role: { enum: ['owner', 'admin', 'member'] },
        },
      },
    },
  },
});

createValidatedCollection('tickets', {
  bsonType: 'object',
  required: ['project', 'creator', 'title', 'status', 'createdAt'],
  properties: {
    project: { bsonType: 'objectId' },
    creator: { bsonType: 'objectId' },
    title: { bsonType: 'string', minLength: 1, maxLength: 160 },
    description: { bsonType: 'string', maxLength: 5000 },
    status: { enum: ['À faire', 'En cours', 'En validation', 'Terminé', 'todo', 'in_progress', 'review', 'done'] },
    estimatedDate: { bsonType: ['date', 'null'] },
    assignees: { bsonType: 'array', items: { bsonType: 'objectId' } },
    createdAt: { bsonType: 'date' },
  },
});

createValidatedCollection('comments', {
  bsonType: 'object',
  required: ['ticket', 'author', 'content', 'createdAt'],
  properties: {
    ticket: { bsonType: 'objectId' },
    author: { bsonType: 'objectId' },
    content: { bsonType: 'string', minLength: 1, maxLength: 2000 },
    createdAt: { bsonType: 'date' },
  },
});

createValidatedCollection('resetTokens', {
  bsonType: 'object',
  required: ['tokenHash', 'user', 'expiresAt'],
  properties: {
    tokenHash: { bsonType: 'string', minLength: 64, maxLength: 64 },
    user: { bsonType: 'objectId' },
    expiresAt: { bsonType: 'date' },
  },
});

db.users.createIndex({ email: 1 }, { unique: true });
db.resetTokens.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
print('Collections validees creees; index unique email active.');

function showRejectedInsert(name, document) {
  const result = db.runCommand({ insert: name, documents: [document] });
  print(`${name}: rejet=${result.writeErrors?.length ? 'OUI' : 'NON'}; code=${result.writeErrors?.[0]?.code || 'aucune'}`);
}

showRejectedInsert('users', { firstName: '', email: 'invalide', password: '' });
showRejectedInsert('projects', { name: '', status: 'inconnu', owner: 'pas-un-objectid', members: [] });
showRejectedInsert('tickets', { title: '', status: 'inconnu', project: 'pas-un-objectid', creator: 'pas-un-objectid' });
showRejectedInsert('comments', { ticket: 'pas-un-objectid', author: 'pas-un-objectid', content: '' });
