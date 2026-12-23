// Execution: mongosh "mongodb://127.0.0.1:27017/uaz_tickets" mongo/03_migration.js
const db = db.getSiblingDB('uaz_tickets');

if (!db.getCollectionNames().includes('taches')) {
  const archivedMigration = db.projects.findOne({ name: 'Reprise de l\'ancienne application' });
  const migratedCount = archivedMigration
    ? db.tickets.countDocuments({
        project: archivedMigration._id,
        description: 'Reprise de l ancienne application',
      })
    : 0;
  if (migratedCount === 16 && db.getCollectionNames().includes('taches_archive')) {
    print('Migration deja verifiee et archivee: 16 tickets.');
    quit(0);
  }
  throw new Error('Collection taches absente. Executez examen_taches.js de remplacement avant la migration.');
}

const sourceCount = db.taches.countDocuments();
if (sourceCount !== 16) {
  throw new Error(`Migration refusee: 16 documents attendus, ${sourceCount} trouves.`);
}

const validTasks = db.taches.find({
  titre: { $type: 'string', $ne: '' },
  fait: { $type: 'bool' },
  creeLe: { $type: 'date' },
}).toArray().length;

let project = db.projects.findOne({ name: 'Reprise de l\'ancienne application' });
if (!project) {
  let owner = db.users.findOne({ email: 'alice.owner@uaz.mg' });
  if (!owner) {
    owner = db.users.findOne({});
  }
  if (!owner) throw new Error('Aucun utilisateur disponible pour devenir proprietaire.');

  const projectResult = db.projects.insertOne({
    name: 'Reprise de l\'ancienne application',
    description: 'Migration des taches de l ancienne application',
    status: 'active',
    owner: owner._id,
    members: [{ user: owner._id, role: 'owner' }],
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  project = db.projects.findOne({ _id: projectResult.insertedId });
}

if (!project.owner) throw new Error('Le projet de reprise n a pas de proprietaire.');

const existingMigrated = db.tickets.countDocuments({
  project: project._id,
  description: 'Reprise de l ancienne application',
});

if (existingMigrated > 0) {
  print(`Migration idempotente: ${existingMigrated} ticket(s) deja presents.`);
} else {
  const inserted = db.taches.find().sort({ creeLe: 1 }).toArray();
  const documents = inserted.map((task) => ({
    project: project._id,
    creator: project.owner,
    title: task.titre,
    description: 'Reprise de l ancienne application',
    status: task.fait ? 'Terminé' : 'À faire',
    estimatedDate: new Date(task.creeLe.getTime() + 14 * 86400000),
    assignees: [],
    createdAt: task.creeLe,
    updatedAt: new Date(),
  }));
  db.tickets.insertMany(documents);
}

const migratedCount = db.tickets.countDocuments({
  project: project._id,
  description: 'Reprise de l ancienne application',
});
if (migratedCount !== 16) {
  throw new Error(`Verification echouee: ${migratedCount}/16 tickets migrés.`);
}

if (db.getCollectionNames().includes('taches_archive')) {
  throw new Error('taches_archive existe deja; archivage annule pour eviter les conflits.');
}

db.taches.renameCollection('taches_archive');
print(`Migration verifiee: ${migratedCount} tickets.`);
