// Execution dans mongosh: load("mongo/02_donnees.js")
const db = db.getSiblingDB('uaz_tickets');

if (db.users.countDocuments() > 0 || db.projects.countDocuments() > 0 ||
    db.tickets.countDocuments() > 0 || db.comments.countDocuments() > 0) {
  throw new Error('Arret securise: les collections de donnees ne sont pas vides.');
}

const users = [
  ['Alice', 'Rajaonarivelo', 'alice.owner@uaz.mg', '0341000001'],
  ['Bruno', 'Rakoto', 'bruno.admin@uaz.mg', '0341000002'],
  ['Clara', 'Andria', 'clara.member@uaz.mg', '0341000003'],
  ['David', 'Razan', 'david.member@uaz.mg', '0341000004'],
  ['Emma', 'Raso', 'emma.member@uaz.mg', '0341000005'],
  ['Farah', 'Solo', 'farah.external@uaz.mg', '0341000006'],
];

const insertedUsers = users.map(([firstName, lastName, email, phone]) =>
  db.users.insertOne({
    firstName, lastName, email, phone,
    password: '$2b$12$qLTU6QXNZUwA6OMs7.idP.QHYpZrYlfYXazGHk9DjfHsK/3I/HNgW',
    createdAt: new Date(), updatedAt: new Date(),
  }).insertedId
);

const projects = [
  { name: 'Infrastructure UAZ', description: 'Modernisation du parc informatique', status: 'active', owner: insertedUsers[0], members: [
    { user: insertedUsers[0], role: 'owner' }, { user: insertedUsers[1], role: 'admin' },
    { user: insertedUsers[2], role: 'member' }, { user: insertedUsers[3], role: 'member' },
  ] },
  { name: 'Portail de scolarite', description: 'Refonte du portail et suivi des inscriptions', status: 'active', owner: insertedUsers[1], members: [
    { user: insertedUsers[1], role: 'owner' }, { user: insertedUsers[2], role: 'admin' },
    { user: insertedUsers[4], role: 'member' },
  ] },
  { name: 'Archivage documentaire', description: 'Ancien projet documentaire ferme', status: 'archived', owner: insertedUsers[0], members: [
    { user: insertedUsers[0], role: 'owner' }, { user: insertedUsers[4], role: 'member' },
  ] },
];

const projectIds = projects.map((project) => db.projects.insertOne({
  ...project, createdAt: new Date(), updatedAt: new Date(),
}).insertedId);

const statuses = ['À faire', 'En cours', 'En validation', 'Terminé'];
const now = new Date();
const ticketIds = [];

for (let i = 1; i <= 20; i += 1) {
  const projectIndex = i <= 8 ? 0 : i <= 15 ? 1 : 2;
  const status = statuses[(i - 1) % statuses.length];
  const overdue = i <= 3;
  const estimatedDate = overdue
    ? new Date(now.getTime() - (i * 86400000))
    : new Date(now.getTime() + ((i % 10) + 1) * 86400000);
  const assignees = i === 10 ? [] : [
    i % 2 === 0 ? insertedUsers[2] : insertedUsers[3],
  ];
  const createdAt = new Date(now.getTime() - ((21 - i) * 86400000));

  ticketIds.push(db.tickets.insertOne({
    project: projectIds[projectIndex],
    creator: projectIndex === 0 ? insertedUsers[0] : insertedUsers[1],
    title: `Ticket informatique ${i}`,
    description: `Description fonctionnelle du ticket informatique numero ${i}`,
    status,
    estimatedDate,
    assignees,
    createdAt,
    updatedAt: createdAt,
  }).insertedId);
}

for (let i = 1; i <= 30; i += 1) {
  db.comments.insertOne({
    ticket: ticketIds[(i - 1) % ticketIds.length],
    author: insertedUsers[(i - 1) % 5],
    content: `Commentaire de suivi numero ${i}`,
    createdAt: new Date(now.getTime() - ((31 - i) * 3600000)),
    updatedAt: now,
  });
}

print(`Utilisateurs: ${db.users.countDocuments()}`);
print(`Projets: ${db.projects.countDocuments()}`);
print(`Tickets: ${db.tickets.countDocuments()}`);
print(`Commentaires: ${db.comments.countDocuments()}`);
