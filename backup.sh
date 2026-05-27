#!/bin/sh

# Database backup script for Crypto Casino Platform
# Runs daily via cron in Docker container

BACKUP_DIR="/backups"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="${BACKUP_DIR}/casino_backup_${TIMESTAMP}.sql"
RETENTION_DAYS=30

echo "Starting database backup at $(date)"

# Create backup directory if it doesn't exist
mkdir -p ${BACKUP_DIR}

# Perform PostgreSQL dump
pg_dump -h db -U casino_user -d crypto_casino > ${BACKUP_FILE}

if [ $? -eq 0 ]; then
    echo "Backup successful: ${BACKUP_FILE}"
    
    # Compress the backup
    gzip ${BACKUP_FILE}
    echo "Backup compressed: ${BACKUP_FILE}.gz"
    
    # Calculate size
    SIZE=$(du -h "${BACKUP_FILE}.gz" | cut -f1)
    echo "Backup size: ${SIZE}"
    
    # Remove old backups (older than RETENTION_DAYS)
    find ${BACKUP_DIR} -name "casino_backup_*.sql.gz" -type f -mtime +${RETENTION_DAYS} -delete
    echo "Old backups cleaned up (keeping last ${RETENTION_DAYS} days)"
    
else
    echo "ERROR: Backup failed!"
    exit 1
fi

# Optional: Upload to cloud storage (S3, GCS, etc.)
# Uncomment and configure for production
# aws s3 cp ${BACKUP_FILE}.gz s3://your-bucket/backups/

# Optional: Send notification on failure
# if [ $? -ne 0 ]; then
#     curl -X POST https://api.telegram.org/bot${BOT_TOKEN}/sendMessage \
#         -d chat_id=${CHAT_ID} \
#         -d text="Database backup failed!"
# fi

echo "Backup process completed at $(date)"

# Keep the container running and schedule next backup
# Run backup every 24 hours
while true; do
    sleep 86400
    exec $0
done
