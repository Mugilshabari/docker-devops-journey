# IT Support Ticket Management System

A containerized IT Support Ticket Management System built with **Python
Flask, PostgreSQL, Nginx, and Docker Compose**.

This project demonstrates practical DevOps concepts including
multi-container orchestration, reverse proxying, load balancing,
persistent storage, container security, resource management, logging,
and PostgreSQL backup and recovery.

## Architecture

``` text
                    User / Browser
                          |
                          v
                  http://localhost:8070
                          |
                          v
                     Nginx Proxy
                          |
                +---------+---------+
                |                   |
                v                   v
           Backend 1            Backend 2
           Flask API            Flask API
                |                   |
                +---------+---------+
                          |
                          v
                     PostgreSQL
                    Host port 5433
                          |
                          v
                  Persistent Volume
```

## Technology Stack

  Component                Technology
  ------------------------ -------------------------
  Frontend                 HTML, CSS, JavaScript
  Backend                  Python, Flask, Gunicorn
  Database                 PostgreSQL 17
  Reverse proxy            Nginx
  Containerization         Docker
  Orchestration            Docker Compose
  Vulnerability scanning   Trivy

## Project Structure

``` text
it-support-ticket-system/
├── backend/
│   ├── Dockerfile
│   ├── Dockerfile.single
│   ├── .dockerignore
│   ├── app.py
│   └── requirements.txt
├── database/
│   └── init.sql
├── frontend/
│   ├── Dockerfile
│   ├── index.html
│   ├── css/style.css
│   └── js/app.js
├── nginx/
│   └── nginx.conf
├── scripts/
│   └── backup-db.sh
├── screenshots/
│   ├── 01-application-ui.png
│   ├── 02-api-response.png
│   ├── 03-docker-containers.png
│   ├── 04-load-balancing.png
│   ├── 05-resource-monitoring.png
│   ├── 06-security-scan.png
│   ├── 07-database-backup.png
│   └── 08-database-restore.png
├── backups/                 # Ignored by Git
├── .env                     # Not committed
├── .gitignore
├── docker-compose.yml
└── README.md
```

## Application Features

-   Create, view, update, and delete support tickets.
-   Manage technicians.
-   Store ticket information in PostgreSQL.
-   Serve the frontend through Nginx.
-   Route API requests through Nginx to the backend.
-   Run two backend replicas.
-   Persist database records using a Docker named volume.

## Application Access

  Service                     Address
  --------------------------- ------------------------------------
  Frontend                    http://localhost:8070
  API health check            http://localhost:8070/api/health
  Tickets API                 http://localhost:8070/api/tickets
  Backend instance endpoint   http://localhost:8070/api/instance
  PostgreSQL                  localhost:5433

The backend listens on its internal container port `5000`; it is not
published directly to the host. API requests are accessed through Nginx.

## Environment Configuration

Application configuration is stored in the root `.env` file. The
database settings include:

``` env
POSTGRES_DB=itsm_db
POSTGRES_USER=itsm_user
POSTGRES_PASSWORD=your_secure_password
```

Use the credentials configured in your local environment. Do not commit
`.env` or real secrets to Git.

## Run the Application

### 1. Clone the repository

``` bash
git clone <your-repository-url>
cd it-support-ticket-system
```

### 2. Configure environment variables

Create the root `.env` file and provide the database credentials
required by `docker-compose.yml`.

### 3. Build and start the containers

``` bash
docker compose up -d --build --scale backend=2
```

### 4. Check container status

``` bash
docker compose ps
```

### 5. Test the API

``` bash
curl -s http://localhost:8070/api/health
```

Expected response:

``` json
{
  "database": "connected",
  "status": "healthy"
}
```

## Docker Networking

Docker Compose creates a bridge network for the application. Containers
communicate with one another using Compose service names.

  Service              Container port       Host port
  ------------------ ---------------- ---------------
  Nginx / frontend                 80            8070
  Backend                        5000   Not published
  PostgreSQL                     5432            5433

Nginx proxies API requests to the backend service. The backend service
has two replicas.

## Persistent Database Storage

PostgreSQL data is stored in the existing Docker named volume:

``` text
it-support-ticket-system_itsm_postgres_data
```

Inspect the volume:

``` bash
docker volume inspect it-support-ticket-system_itsm_postgres_data
```

The named volume allows database records to survive container
recreation.

**Important:** Do not use `docker compose down -v` when you need to
preserve database data. The `-v` option removes Compose-managed named
volumes.

## Backend Container Security

The backend image was hardened with the following measures:

-   Multi-stage Docker build.
-   Debian security package updates.
-   Non-root application user (`appuser`, UID 999).
-   Removal of unnecessary packaging tools from the runtime image.
-   `.dockerignore` to exclude unnecessary build-context files and
    secrets.
-   Trivy vulnerability scanning.

### Trivy scan

Run a scan for HIGH and CRITICAL vulnerabilities that have available
fixes:

``` bash
trivy image \
  --scanners vuln \
  --severity HIGH,CRITICAL \
  --ignore-unfixed \
  it-support-ticket-system-backend
```

The final secured backend image scan during this project reported zero
HIGH and CRITICAL vulnerabilities under this scan configuration.

`--ignore-unfixed` filters out vulnerabilities for which no fix is
available; it does not fix vulnerabilities itself.

## Resource Management

CPU and memory limits are configured for the backend replicas in Docker
Compose.

  Resource        Limit   Reservation
  ---------- ---------- -------------
  CPU          0.50 CPU      0.10 CPU
  Memory        256 MiB        64 MiB

View current resource usage:

``` bash
docker stats --no-stream
```

Inspect the effective limits on a backend container:

``` bash
docker inspect it-support-ticket-system-backend-1 \
  --format 'Memory: {{.HostConfig.Memory}} bytes | Nano CPUs: {{.HostConfig.NanoCpus}}'
```

## Logging and Log Rotation

Docker JSON-file logging is configured for the backend, frontend, and
database services:

``` yaml
logging:
  driver: "json-file"
  options:
    max-size: "10m"
    max-file: "3"
```

View service logs:

``` bash
docker compose logs --tail=50 backend
docker compose logs --tail=50 frontend
docker compose logs --tail=50 db
```

Follow backend logs:

``` bash
docker compose logs -f backend
```

## PostgreSQL Backup and Restore

The project uses PostgreSQL custom-format backups created with
`pg_dump`. Backup files are stored in the local `backups/` directory,
which is excluded from Git.

### Manual backup

Create a backup inside the PostgreSQL container:

``` bash
docker exec itsm-postgres pg_dump \
  -U itsm_user \
  -d itsm_db \
  -F c \
  -f /tmp/itsm_backup.dump
```

Copy the backup to the host:

``` bash
mkdir -p backups

docker cp itsm-postgres:/tmp/itsm_backup.dump \
  ./backups/itsm_backup.dump
```

### Automated backup

The backup script is located at:

``` text
scripts/backup-db.sh
```

Make it executable and run it:

``` bash
chmod +x scripts/backup-db.sh
./scripts/backup-db.sh
```

The script:

1.  Checks that the PostgreSQL container is running.
2.  Creates a timestamped custom-format backup.
3.  Copies the backup from the container to the host.
4.  Removes the temporary backup file from the container.
5.  Checks that the host backup exists and is non-empty.
6.  Retains the latest seven timestamped `itsm_db_*.dump` files.

Example filename:

``` text
backups/itsm_db_20261123_230502.dump
```

The retention rule applies to timestamped `itsm_db_*.dump` files. The
original `itsm_backup.dump` does not match that pattern and is not
removed by the retention block.

### Inspect a backup archive

Use a temporary PostgreSQL utility container and mount the backup
directory read-only:

``` bash
docker run --rm \
  -v "$(pwd)/backups:/backups:ro" \
  postgres:17 \
  pg_restore -l /backups/itsm_db_20261123_230502.dump
```

This lists the archive contents without restoring or changing a
database.

### Restore into a separate test database

The following procedure restores a host backup into a separate database.
It does not overwrite the original `itsm_db`.

First, copy the selected backup into the PostgreSQL container:

``` bash
docker cp backups/itsm_backup.dump \
  itsm-postgres:/tmp/itsm_backup.dump
```

Create a separate test database:

``` bash
docker exec itsm-postgres createdb \
  -U itsm_user \
  itsm_restore_test
```

Restore the archive:

``` bash
docker exec itsm-postgres pg_restore \
  -U itsm_user \
  -d itsm_restore_test \
  /tmp/itsm_backup.dump
```

### Verify restored data

List the restored tables:

``` bash
docker exec itsm-postgres psql \
  -U itsm_user \
  -d itsm_restore_test \
  -c "\dt"
```

Display restored ticket records:

``` bash
docker exec itsm-postgres psql \
  -U itsm_user \
  -d itsm_restore_test \
  -c "SELECT id, subject, department, priority, status FROM tickets ORDER BY id;"
```

Check ticket and technician counts:

``` bash
docker exec itsm-postgres psql \
  -U itsm_user \
  -d itsm_restore_test \
  -c "SELECT COUNT(*) FROM tickets;"

docker exec itsm-postgres psql \
  -U itsm_user \
  -d itsm_restore_test \
  -c "SELECT COUNT(*) FROM technicians;"
```

The restore test completed successfully during development: four tickets
and three technicians were restored. The `ticket_assignments` table was
also restored and contained zero records in the tested backup.

**Recovery note:** Keep backup files outside the database container as
well. For production recovery, first preserve the current database state
and verify the selected backup before planning any replacement of the
live database.

## Useful Docker Commands

Check running services:

``` bash
docker compose ps
```

View logs:

``` bash
docker compose logs
```

Monitor resource usage:

``` bash
docker stats --no-stream
```

Inspect backend processes:

``` bash
docker compose top backend
```

Validate the Compose configuration:

``` bash
docker compose config -q
```

Rebuild and recreate the backend replicas:

``` bash
docker compose build backend
docker compose up -d --no-deps --force-recreate --scale backend=2 backend
```

Stop application containers without deleting named volumes:

``` bash
docker compose down
```

## Application Screenshots

### 1. Application Dashboard

![IT Support Ticket Management
Dashboard](screenshots/01-application-ui.png)

### 2. Backend API Response

![Backend API Health and Ticket
Response](screenshots/02-api-response.png)

### 3. Docker Containers

![Docker Compose Containers](screenshots/03-docker-containers.png)

### 4. Nginx Load Balancing

![Backend Load Balancing](screenshots/04-load-balancing.png)

### 5. Resource Monitoring

![Docker Resource Monitoring](screenshots/05-resource-monitoring.png)

### 6. Trivy Security Scan

![Trivy Security Scan](screenshots/06-security-scan.png)

### 7. PostgreSQL Database Backup

![Automated PostgreSQL Backup](screenshots/07-database-backup.png)

### 8. PostgreSQL Database Restore

![PostgreSQL Restore Verification](screenshots/08-database-restore.png)

## DevOps Concepts Practiced

-   Docker images and containers.
-   Dockerfiles and multi-stage builds.
-   Docker Compose orchestration.
-   Docker bridge networking and service discovery.
-   Nginx reverse proxy and load balancing.
-   Multiple backend replicas.
-   PostgreSQL persistence using named volumes.
-   Container security and non-root execution.
-   Image vulnerability scanning using Trivy.
-   CPU and memory resource limits.
-   Docker logging and log rotation.
-   PostgreSQL backup and restore.
-   Automated backup scripts and retention.

## Project Status

The project demonstrates a multi-container application with a Python
backend, PostgreSQL database, Nginx reverse proxy, two backend replicas,
container security hardening, resource limits, log rotation, and a
tested database backup and recovery workflow.

## Author

DevOps Learning Journey --- Docker Project
