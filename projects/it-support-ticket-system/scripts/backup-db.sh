
#!/bin/bash

# PostgreSQL database backup script

set -euo pipefail

CONTAINER_NAME="itsm-postgres"
DB_NAME="itsm_db"
DB_USER="itsm_user"

BACKUP_DIR="./backups"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.dump"
TEMP_FILE="/tmp/${DB_NAME}_backup.dump"

echo "Starting PostgreSQL backup..."

# Create backup directory
mkdir -p "$BACKUP_DIR"

# Check PostgreSQL container status
if [[ "$(docker inspect -f '{{.State.Running}}' "$CONTAINER_NAME" 2>/dev/null || true)" != "true" ]]; then
    echo "ERROR: PostgreSQL container is not running."
    exit 1
fi

# Create backup inside PostgreSQL container
docker exec "$CONTAINER_NAME" pg_dump \
    -U "$DB_USER" \
    -d "$DB_NAME" \
    -F c \
    -f "$TEMP_FILE"

# Copy backup to host
docker cp "${CONTAINER_NAME}:${TEMP_FILE}" "$BACKUP_FILE"

# Remove temporary backup
docker exec "$CONTAINER_NAME" rm -f "$TEMP_FILE"

# Verify backup file exists and is not empty
if [[ ! -s "$BACKUP_FILE" ]]; then
    echo "ERROR: Backup file is missing or empty."
    exit 1
fi

echo "Backup created: $BACKUP_FILE"

# Retain only the latest 7 timestamped backups
echo "Applying backup retention policy..."

mapfile -t OLD_BACKUPS < <(
    find "$BACKUP_DIR" \
        -maxdepth 1 \
        -type f \
        -name "${DB_NAME}_*.dump" \
        -printf '%T@ %p\n' |
    sort -rn |
    tail -n +8 |
    cut -d' ' -f2-
)

for old_backup in "${OLD_BACKUPS[@]}"; do
    rm -f -- "$old_backup"
    echo "Removed old backup: $old_backup"
done

echo "Retention policy applied: latest 7 backups retained."
echo "Backup completed successfully!"
ls -lh "$BACKUP_FILE"
