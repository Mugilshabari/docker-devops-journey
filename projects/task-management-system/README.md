# 🚀 Task Management System

A full-stack Task Management System developed using **React, Node.js, Python FastAPI, PostgreSQL, Redis, and Docker Compose**.

This project demonstrates a microservices-based application with JWT authentication, Role-Based Access Control (RBAC), task management, and Redis caching.

The application is containerized using Docker and orchestrated using Docker Compose.

---

## 📸 Application Screenshots

### 🔐 Login Page
![Login Page](screenshots/login.png)

### 📝 Registration Page
![Registration Page](screenshots/register.png)

### 👑 Admin Dashboard
![Admin Dashboard](screenshots/admin-dashboard.png)

### 👨‍💼 Team Lead Dashboard
![Team Lead Dashboard](screenshots/team-lead-dashboard.png)

### 👨‍💻 Developer Dashboard
![Developer Dashboard](screenshots/developer-dashboard.png)

### 👥 User Management
![User Management](screenshots/user-management.png)

### 🐳 Docker Containers
![Docker Containers](screenshots/docker-containers.png)

---

## 🏗️ Application Architecture

The application follows a microservices architecture.

```text
                  React Frontend
                    Port 8060
                        |
                       Nginx
                        |
                   API Gateway
                    Node.js
                   Port 8000
                        |
              +---------+---------+
              |                   |
         Auth Service        Task Service
           FastAPI              FastAPI
          Port 8001            Port 8002
              |                   |
              +---------+---------+
                        |
                    PostgreSQL
                    Port 5434

                    Redis Cache
                    Port 6379
```

## 🛠️ Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js |
| Frontend Web Server | Nginx |
| API Gateway | Node.js, Express.js |
| Authentication Service | Python, FastAPI |
| Task Service | Python, FastAPI |
| Database | PostgreSQL |
| Caching | Redis |
| Authentication | JWT |
| Containerization | Docker |
| Container Orchestration | Docker Compose |
| Version Control | Git, GitHub |

---

## ✨ Application Features

### 🔐 Authentication
- User registration and login.
- JWT-based authentication.
- Secure password hashing.
- Protected API endpoints.

### 👥 Role-Based Access Control (RBAC)

Three user roles are supported:

| Permission | Admin | Team Lead | Developer |
|---|:---:|:---:|:---:|
| View Tasks | ✅ | ✅ | ✅ |
| Create Tasks | ✅ | ✅ | ❌ |
| Edit Tasks | ✅ | ✅ | Assigned Tasks |
| Delete Tasks | ✅ | ❌ | ❌ |
| View Users | ✅ | ❌ | ❌ |
| Change User Roles | ✅ | ❌ | ❌ |

### 📋 Task Management
- Create and manage tasks.
- Assign tasks to users.
- Set task priorities.
- Track task status.
- Update task information.
- Role-based task operations.

### ⚡ Redis Caching
- Redis integration for task retrieval.
- Cache expiration using TTL.
- Cache invalidation when task data changes.

---

## 🐳 Docker Implementation

Each application component runs inside its own Docker container.

Services include:

- Frontend
- API Gateway
- Authentication Service
- Task Service
- PostgreSQL
- Redis

Docker Compose manages the multi-container application and service communication.

### Docker Commands

Build and start all services:

```bash
docker compose up -d --build
```

Check running containers:

```bash
docker compose ps
```

View application logs:

```bash
docker compose logs -f
```

Stop containers:

```bash
docker compose down
```

---

## 📂 Project Structure

```text
task-management-system/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── App.css
│   ├── Dockerfile
│   └── nginx.conf
│
├── api-gateway/
│   ├── server.js
│   └── Dockerfile
│
├── services/
│   ├── auth-service/
│   │   ├── app/
│   │   └── Dockerfile
│   │
│   └── task-service/
│       ├── app/
│       └── Dockerfile
│
├── screenshots/
│
├── docker-compose.yml
├── .env
├── .gitignore
└── README.md
```

---

## ⚙️ Prerequisites

Install the following tools:

- Docker
- Docker Compose
- Git

## 🚀 Setup and Installation

### 1. Clone the repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
```

### 2. Navigate to the project

```bash
cd task-management-system
```

### 3. Configure environment variables

Create a `.env` file in the project root.

Add the configuration required by Docker Compose:

```env
POSTGRES_DB=your_database
POSTGRES_USER=your_username
POSTGRES_PASSWORD=your_password
POSTGRES_PORT=5434

SECRET_KEY=your_secure_secret_key

AUTH_SERVICE_HOST=auth-service
AUTH_SERVICE_PORT=8001

TASK_SERVICE_HOST=task-service
TASK_SERVICE_PORT=8002
```

Replace the example values with your own credentials.

**Important:** Never upload `.env` or expose passwords and secret keys on GitHub.

### 4. Build and start the application

```bash
docker compose up -d --build
```

### 5. Verify the containers

```bash
docker compose ps
```

---

## 🌐 Application Access

| Service | URL |
|---|---|
| Frontend | http://localhost:8060 |
| Task Service API Documentation | http://localhost:8002/docs |

---

## 🔌 API Endpoints

### Authentication Service

| Method | Endpoint | Description |
|---|---|---|
| POST | `/users/register` | Register a new user |
| POST | `/users/login` | User login |
| GET | `/users/me` | Get current user profile |
| GET | `/users` | List users (Admin only) |
| PATCH | `/users/{user_id}/role` | Update user role (Admin only) |

### Task Service

| Method | Endpoint | Description |
|---|---|---|
| GET | `/tasks` | Retrieve tasks |
| POST | `/tasks` | Create a task |
| GET | `/tasks/{task_id}` | Retrieve task details |
| PATCH | `/tasks/{task_id}` | Update a task |
| DELETE | `/tasks/{task_id}` | Delete a task |

API access is controlled through authentication and role permissions.

---

## 🎯 DevOps Learning Outcomes

This project helped me practise:

- Containerizing applications using Docker.
- Managing multiple containers using Docker Compose.
- Building a microservices architecture.
- Configuring Nginx as a reverse proxy.
- Managing service-to-service communication.
- Integrating PostgreSQL with FastAPI.
- Implementing Redis caching.
- Managing application configuration using environment variables.
- Implementing JWT authentication.
- Applying Role-Based Access Control.
- Using Git and GitHub for version control.
- Testing APIs and troubleshooting container networking.

---

## 🔮 Future DevOps Enhancements

The following DevOps practices are planned for the next development phase:

- Jenkins CI/CD pipeline.
- Automated application testing.
- Automated Docker image builds.
- Docker image vulnerability scanning using Trivy.
- Application and container monitoring using Prometheus and Grafana.
- Automated deployment.

---

## 👨‍💻 Author

**Mugil**

DevOps & Cloud Computing Learner

---

⭐ If you find this project useful, feel free to explore the repository!
