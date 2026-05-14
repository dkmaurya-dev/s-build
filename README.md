# Syllabuild AI - Standalone Docker Setup

Syllabuild AI is a comprehensive AI-powered course generation platform. This standalone version is containerized using Docker to simplify deployment across different environments.

## 🚀 Services Overview

The application consists of the following services:

| Service | Technology | Internal Port | External Port | Description |
| :--- | :--- | :--- | :--- | :--- |
| **Frontend** | Next.js 15 | 3000 | `3000` | The user interface for creating and managing courses. |
| **Backend** | FastAPI (Python) | 8000 | `8000` | The core API handling logic, database, and LLM integrations. |
| **Worker** | Celery | - | - | Background task processor for long-running AI generation tasks. |
| **DB** | MySQL 8.0 | 3306 | `3306` | Relational database for storing user, course, and session data. |
| **Redis** | Redis Alpine | 6379 | `6379` | Message broker for Celery and caching. |
| **phpMyAdmin**| phpMyAdmin | 80 | `8080` | Web interface for managing the MySQL database. |

---

## 🛠️ Prerequisites

- **Docker Desktop** (for Windows/Mac) or **Docker Engine** (for Linux).
- **Docker Compose** (included with Docker Desktop).
- An `.env` file in the root directory (see [Configuration](#configuration)).

---

## ⚙️ Configuration

1. **Environment Variables**: Use the provided `.env` file template. Ensure the following keys are correctly set:
   - `OPENAI_API_KEY` or `DEEPSEEK_API_KEY`: For AI generation.
   - `AWS_ACCESS_KEY_ID` & `AWS_SECRET_ACCESS_KEY`: For S3 storage (exporting courses).
   - `DB_ROOT_PASSWORD`: Secure password for the MySQL root user.

2. **Keys & Security**:
   - Create a folder named `keys` in the root directory.
   - Ensure `private.pem` is present in the `keys` folder (used for secure LTI/JWT operations).

---

## 🏃 Getting Started

### 1. Build and Start Services
Run the following command in your terminal from the root of the project:

```bash
docker-compose up --build -d
```

*   `--build`: Rebuilds images if there are changes.
*   `-d`: Runs containers in the background (detached mode).

### 2. Verify Containers
Check if all services are running:

```bash
docker-compose ps
```

### 3. Access the Application
- **Frontend**: [http://localhost:3000](http://localhost:3000)
- **Backend API**: [http://localhost:8000](http://localhost:8000)
- **Database (phpMyAdmin)**: [http://localhost:8080](http://localhost:8080)
  - *Server*: `db`
  - *User*: `root`
  - *Password*: (Value of `DB_ROOT_PASSWORD`)

---

## 🛠️ Common Commands

**View Logs**:
To see logs for the backend or worker (useful for debugging AI generation):
```bash
docker-compose logs -f backend
docker-compose logs -f worker
```

**Stop Services**:
```bash
docker-compose down
```

**Full Reset (including Database)**:
*CAUTION: This deletes all data in the database!*
```bash
docker-compose down -v
docker-compose up --build
```

---

## 📝 Maintenance Notes
- **Frontend Build**: The frontend is built in **standalone mode** for production efficiency. If you add new environment variables starting with `NEXT_PUBLIC_`, you must rebuild the frontend container using the `--build` flag.
- **Database Volumes**: Database data is persisted in a Docker volume named `db_data`. It will survive container restarts and `docker-compose down`.
