# 🎫 IT Support Ticket Management System

<p align="center">
  <strong>A hands-on Docker and DevOps project</strong><br>
  A simple ticket-management application built with Python, PostgreSQL, Nginx, and Docker Compose.
</p>

<p align="center">
  <img alt="Docker" src="https://img.shields.io/badge/Docker-Containerized-2496ED?logo=docker&logoColor=white">
  <img alt="Python" src="https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white">
  <img alt="Nginx" src="https://img.shields.io/badge/Nginx-Reverse%20Proxy-009639?logo=nginx&logoColor=white">
</p>

## 📌 About the Project

This project is a small IT support system where users can create and manage support tickets.

For example, an employee can report:
- A laptop that will not start.
- An internet connection problem.
- A software installation request.

The application stores ticket information in a PostgreSQL database. Docker runs the application as separate containers, while Nginx receives browser requests and forwards API requests to the Python backend.

**The main goal:** learn how to build, connect, secure, monitor, and maintain a multi-container application using Docker.

## 🧱 How the Application Works

```text
        User's Browser
              |
              v
      Nginx (port 8070)
        /           \
       v             v
  Frontend       Python API
  HTML/CSS/JS    Backend replicas
                     |
                     v
                PostgreSQL
                     |
                     v
              Docker Volume
             (saved DB data)
```

1. You open the application in your browser.
2. Nginx serves the frontend files.
3. When the frontend requests ticket data, Nginx forwards that request to the Python API.
4. The Python API reads or updates ticket information in PostgreSQL.
5. PostgreSQL stores its data in a Docker named volume, so the data remains when containers are recreated.

**Why two backend containers?** Nginx can distribute API requests between two backend replicas. This is called load balancing.

## 🛠️ Technologies Used

| Technology | What it does in this project |
|---|---|
| HTML, CSS, JavaScript | Displays the application in the browser |
| Python + Flask | Provides the API that handles ticket operations |
| Gunicorn | Runs the Flask application inside the backend container |
| PostgreSQL 17 | Stores tickets and technician information |
| Nginx | Serves the frontend and forwards API requests |
| Docker | Packages each part of the application into a container |
| Docker Compose | Starts and connects all containers |
| Trivy | Scans the backend image for known security vulnerabilities |

## 📁 Project Structure

```text
it-support-ticket-system/
├── backend/
│   ├── Dockerfile          # Instructions to build the Python image
│   ├── .dockerignore       # Files excluded from the Docker build
│   ├── app.py              # Flask API
│   └── requirements.txt    # Python dependencies
├── database/
│   └── init.sql            # Creates and seeds the database tables
├── frontend/
│   ├── Dockerfile
│   ├── index.html
│   ├── css/
│   │   └── style.css
│   └── js/
│       └── app.js
├── nginx/
│   └── nginx.conf          # Nginx reverse-proxy configuration
├── scripts/
│   └── backup-db.sh        # Automated database backup script
├── screenshots/            # Project screenshots
├── backups/                # Local backups (not committed to Git)
├── .env                    # Local database settings (not committed)
├── .gitignore
├── docker-compose.yml
└── README.md
```

## ✨ Application Features

- Create a new support ticket.
- View the list of tickets.
- Update ticket details and status.
- Delete a ticket.
- View technician information.
- Store application data in PostgreSQL.
- Run two backend replicas behind Nginx.

## 🚀 Run the Project

### 1. Clone the repository

Run these commands from the directory where you want to keep the project:

```bash
git clone git@github.com:Mugilshabari/docker-devops-journey.git
cd docker-devops-journey/projects/it-support-ticket-system
```

### 2. Create the environment file

Create a file named `.env` in the project root:

```bash
nano .env
```

Add your local database settings:

```env
POSTGRES_DB=itsm_db
POSTGRES_USER=itsm_user
POSTGRES_PASSWORD=replace_with_a_strong_password
```

Save the file. Use your own strong password. **Do not upload `.env` to GitHub.**

### 3. Build and start the containers

```bash
docker compose up -d --build --scale backend=2
```

What this command means:
- `up` starts the application services.
- `-d` runs them in the background.
- `--build` builds images before starting.
- `--scale backend=2` starts two backend containers.

### 4. Check the containers

```bash
docker compose ps
```

The backend and database should become healthy. The frontend should be running.

### 5. Open the application

| Service | Address |
|---|---|
| Web application | http://localhost:8070 |
| API health check | http://localhost:8070/api/health |
| Tickets API | http://localhost:8070/api/tickets |
| Backend instance test | http://localhost:8070/api/instance |
| PostgreSQL from your host | `localhost:5433` |

The backend uses port `5000` inside the Docker network. It is not exposed directly on your computer; Nginx forwards API requests to it.

### 6. Check the API

```bash
curl http://localhost:8070/api/health
```

A healthy response looks like this:

```json
{
  "database": "connected",
  "status": "healthy"
}
```

## 🌐 Docker Networking and Load Balancing

Docker Compose creates a private network for the application containers.

Containers can find each other by their Compose service names. For example, Nginx sends API requests to the `backend` service, and the backend connects to the `db` service.

| Service | Port inside Docker | Port on your computer |
|---|---:|---:|
| Frontend / Nginx | 80 | 8070 |
| Backend | 5000 | Not exposed |
| PostgreSQL | 5432 | 5433 |

**Load balancing** means distributing requests across more than one backend container. In this project, Nginx forwards API traffic to the two backend replicas.

To see which backend replica responds, open:

```text
http://localhost:8070/api/instance
```

Refresh or call the endpoint multiple times to observe the responding container hostname.

## 💾 Database Persistence

PostgreSQL stores its data in a Docker named volume:

```text
it-support-ticket-system_itsm_postgres_data
```

A named volume keeps database files outside the short-lived container. This means recreating the PostgreSQL container does not automatically erase the stored records.

To inspect the volume:

```bash
docker volume inspect it-support-ticket-system_itsm_postgres_data
```

> ⚠️ **Important:** Do not run `docker compose down -v` if you want to keep the database data. The `-v` option can remove Compose-managed volumes. Use `docker compose down` when you only want to stop and remove the containers and network.

## 🔐 Backend Image Security

The backend image was improved with several security practices:

- **Multi-stage build:** separates dependency installation from the final runtime image.
- **Security package updates:** updates Debian packages in the runtime image.
- **Non-root user:** runs the application as `appuser` instead of the root user.
- **Smaller runtime contents:** removes unnecessary Python packaging tools from the final image.
- **`.dockerignore`:** keeps files such as `.env`, caches, and local virtual environments out of the Docker build context.
- **Trivy scan:** checks the image for publicly known vulnerabilities.

### Scan the backend image with Trivy

```bash
trivy image \
  --scanners vuln \
  --severity HIGH,CRITICAL \
  --ignore-unfixed \
  it-support-ticket-system-backend
```

In the final scan performed during this project, the image had **zero HIGH and zero CRITICAL findings** with these scan options.

`--ignore-unfixed` hides findings that do not have an available fix. It does not repair vulnerabilities. A scan result can also change when vulnerability databases are updated.

## 📊 CPU and Memory Limits

The backend containers have resource limits configured in `docker-compose.yml`.

| Resource | Maximum limit | Reserved amount |
|---|---:|---:|
| CPU | 0.5 CPU | 0.1 CPU |
| Memory | 256 MiB | 64 MiB |

In simple terms:
- **Limit** is the maximum resource amount the container is allowed to use.
- **Reservation** is the amount Docker uses when considering the service's expected resource needs.

View live container usage:

```bash
docker stats
```

Show a one-time snapshot:

```bash
docker stats --no-stream
```

## 📝 Container Logs and Log Rotation

The services use Docker's `json-file` logging driver. Log rotation is configured with:

```yaml
logging:
  driver: "json-file"
  options:
    max-size: "10m"
    max-file: "3"
```

This keeps each log file up to 10 MB and retains up to three files per container, helping prevent logs from growing without limit.

View logs:

```bash
docker compose logs --tail=50 backend
docker compose logs --tail=50 frontend
docker compose logs --tail=50 db
```

Follow backend logs continuously:

```bash
docker compose logs -f backend
```

Press `Ctrl + C` to stop following the logs.

## 🗄️ PostgreSQL Backup and Restore

A **backup** is a separate copy of the database. A **restore** loads that copy into a database so that its data can be recovered or tested.

Backup files are stored in the local `backups/` folder. This folder is excluded from Git because database backups should not be committed to the source repository.

### Create a manual backup

Create a PostgreSQL custom-format backup inside the database container:

```bash
docker exec itsm-postgres pg_dump \
  -U itsm_user \
  -d itsm_db \
  -F c \
  -f /tmp/itsm_backup.dump
```

Copy the backup file from the container to your project folder:

```bash
mkdir -p backups

docker cp itsm-postgres:/tmp/itsm_backup.dump \
  ./backups/itsm_backup.dump
```

### Run the automated backup script

The script `scripts/backup-db.sh` performs the backup steps for you.

```bash
chmod +x scripts/backup-db.sh
./scripts/backup-db.sh
```

The script:
1. Checks that the PostgreSQL container is running.
2. Creates a backup with the current date and time in its filename.
3. Copies the backup to your computer's `backups/` folder.
4. Removes the temporary copy from the container.
5. Checks that the copied backup exists and is not empty.
6. Keeps the latest seven timestamped `itsm_db_*.dump` backups.

Example backup filename:

```text
backups/itsm_db_20261123_230502.dump
```

The retention rule applies to timestamped `itsm_db_*.dump` files. It does not remove the separate `itsm_backup.dump` file.

### Inspect a backup file

This command lists the contents of the backup. It does not restore data or change the database.

```bash
docker run --rm \
  -v "$(pwd)/backups:/backups:ro" \
  postgres:17 \
  pg_restore -l /backups/itsm_db_20261123_230502.dump
```

### Test restoring into a separate database

The following steps restore a backup into `itsm_restore_test`. They do **not** overwrite the original `itsm_db` database.

Copy the backup into the PostgreSQL container:

```bash
docker cp backups/itsm_backup.dump \
  itsm-postgres:/tmp/itsm_backup.dump
```

Create a separate test database:

```bash
docker exec itsm-postgres createdb \
  -U itsm_user \
  itsm_restore_test
```

Restore the backup into that test database:

```bash
docker exec itsm-postgres pg_restore \
  -U itsm_user \
  -d itsm_restore_test \
  /tmp/itsm_backup.dump
```

Check that the tables were restored:

```bash
docker exec itsm-postgres psql \
  -U itsm_user \
  -d itsm_restore_test \
  -c "\dt"
```

Check the restored ticket records:

```bash
docker exec itsm-postgres psql \
  -U itsm_user \
  -d itsm_restore_test \
  -c "SELECT id, subject, department, priority, status FROM tickets ORDER BY id;"
```

Check the number of tickets and technicians:

```bash
docker exec itsm-postgres psql \
  -U itsm_user \
  -d itsm_restore_test \
  -c "SELECT COUNT(*) FROM tickets;"

docker exec itsm-postgres psql \
  -U itsm_user \
  -d itsm_restore_test \
  -c "SELECT COUNT(*) FROM technicians;"
```

During this project's restore test, the backup successfully restored **4 tickets and 3 technicians**. The `ticket_assignments` table was also restored and had zero records in that backup.

> ✅ The restore test used a separate database. The original application database and its data were left in place.

## 🧰 Useful Docker Commands

| Command | What it does |
|---|---|
| `docker compose ps` | Shows the application's containers |
| `docker compose logs` | Shows service logs |
| `docker compose logs -f backend` | Follows backend logs |
| `docker stats --no-stream` | Shows current resource usage once |
| `docker compose top backend` | Shows processes running in backend containers |
| `docker compose config -q` | Checks the Compose configuration |
| `docker compose down` | Stops and removes containers and the Compose network; keeps named volumes |
| `docker compose up -d` | Starts services in the background |

Rebuild and recreate only the backend replicas:

```bash
docker compose build backend

docker compose up -d \
  --no-deps \
  --force-recreate \
  --scale backend=2 \
  backend
```

## 🖼️ Screenshots

### 1. Application dashboard
![Application dashboard](screenshots/01-application-ui.png)

### 2. API response
![API response](screenshots/02-api-response.png)

### 3. Docker containers
![Docker containers](screenshots/03-docker-containers.png)

### 4. Nginx load balancing
![Load balancing test](screenshots/04-load-balancing.png)

### 5. Resource monitoring
![Docker resource monitoring](screenshots/05-resource-monitoring.png)

### 6. Trivy security scan
![Trivy security scan](screenshots/06-security-scan.png)

### 7. Database backup
![PostgreSQL database backup](screenshots/07-database-backup.png)

### 8. Database restore
![PostgreSQL database restore](screenshots/08-database-restore.png)


## 🎓 What I Learned

By completing this project, I practised:

- Building Docker images and running containers.
- Writing Dockerfiles and using multi-stage builds.
- Connecting services with Docker Compose networking.
- Using Nginx as a reverse proxy and load balancer.
- Running multiple backend replicas.
- Persisting PostgreSQL data with Docker volumes.
- Running containers as a non-root user.
- Scanning images for vulnerabilities with Trivy.
- Setting CPU and memory limits.
- Configuring container log rotation.
- Creating database backups and testing restores.

---

**Project:** IT Support Ticket Management System  
**Focus:** Docker, Python, PostgreSQL, Nginx, and practical DevOps

## 👨‍💻 Author

**Mugilshabari**

- GitHub: [@Mugilshabari](https://github.com/Mugilshabari)
- Repository: [docker-devops-journey](https://github.com/Mugilshabari/docker-devops-journey)

