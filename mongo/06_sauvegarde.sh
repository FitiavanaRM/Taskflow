#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${1:-./backup_uaz_tickets}"
if [[ "$BACKUP_DIR" == "/" || "$BACKUP_DIR" == "." || "$BACKUP_DIR" == ".." ]]; then
  echo "Destination refusee: utilisez un sous-dossier specifique." >&2
  exit 1
fi
if [[ -e "$BACKUP_DIR" ]]; then
  echo "Destination deja existante: utilisez un nouveau dossier." >&2
  exit 1
fi
mkdir -p "$BACKUP_DIR"
mongodump --db uaz_tickets --out "$BACKUP_DIR"
mongorestore --drop --nsFrom "uaz_tickets.*" --nsTo "uaz_tickets_verif.*" "$BACKUP_DIR/uaz_tickets"

mongosh uaz_tickets --quiet --eval '
  print(db.getCollectionNames().sort().map(n => n + "=" + db[n].countDocuments()).join("\n"));
'
mongosh uaz_tickets_verif --quiet --eval '
  print(db.getCollectionNames().sort().map(n => n + "=" + db[n].countDocuments()).join("\n"));
'
