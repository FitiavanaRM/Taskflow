// Execution: mongosh examen_taches.js

const databaseName = 'uaz_tickets';
const db = db.getSiblingDB(databaseName);

const existingCollections = db.getCollectionNames();
if (existingCollections.length > 0) {
  const existingTasks = db.taches.countDocuments();
  if (existingTasks > 0) {
    throw new Error(
      `Arret securise : la base ${databaseName} contient deja ${existingTasks} document(s) dans taches.`
    );
  }
  throw new Error(
    `Arret securise : la base ${databaseName} contient deja des collections.`
  );
}

const tasks = [
  { titre: 'Sauvegarder la base de la scolarite', fait: true, creeLe: ISODate('2026-10-05T14:00:00Z') },
  { titre: 'Installer les mises a jour de securite', fait: true, creeLe: ISODate('2026-10-06T09:30:00Z') },
  { titre: 'Configurer les comptes utilisateurs', fait: true, creeLe: ISODate('2026-10-08T11:15:00Z') },
  { titre: 'Verifier les journaux du serveur', fait: true, creeLe: ISODate('2026-10-10T16:45:00Z') },
  { titre: 'Documenter la procedure de restauration', fait: true, creeLe: ISODate('2026-10-12T08:20:00Z') },
  { titre: 'Tester la sauvegarde automatisee', fait: true, creeLe: ISODate('2026-10-15T13:10:00Z') },
  { titre: 'Migrer les donnees vers MongoDB', fait: false, creeLe: ISODate('2026-10-18T10:00:00Z') },
  { titre: 'Mettre en place les sauvegardes quotidiennes', fait: false, creeLe: ISODate('2026-10-20T15:25:00Z') },
  { titre: 'Revoir les droits des administrateurs', fait: false, creeLe: ISODate('2026-10-22T09:40:00Z') },
  { titre: 'Ajouter la surveillance du reseau', fait: false, creeLe: ISODate('2026-10-24T14:05:00Z') },
  { titre: 'Rediger la documentation utilisateur', fait: false, creeLe: ISODate('2026-10-27T11:35:00Z') },
  { titre: 'Corriger les erreurs du serveur web', fait: false, creeLe: ISODate('2026-11-01T17:15:00Z') },
  { titre: 'Auditer les dependances Node.js', fait: false, creeLe: ISODate('2026-11-03T10:50:00Z') },
  { titre: 'Planifier le test de reprise', fait: false, creeLe: ISODate('2026-11-06T12:30:00Z') },
  { titre: 'Configurer les alertes de disque plein', fait: false, creeLe: ISODate('2026-11-09T08:45:00Z') },
  { titre: 'Former les utilisateurs au portail', fait: false, creeLe: ISODate('2026-11-12T16:20:00Z') },
];

const result = db.taches.insertMany(tasks);
const created = db.taches.countDocuments();
const completed = db.taches.countDocuments({ fait: true });
const notCompleted = db.taches.countDocuments({ fait: false });

print(`Base: ${databaseName}`);
print(`Taches creees: ${created}`);
print(`Taches terminees: ${completed}`);
print(`Taches non terminees: ${notCompleted}`);
print(`Documents inseres: ${Object.keys(result.insertedIds).length}`);