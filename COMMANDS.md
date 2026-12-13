# ThreatWeave development commands

Start with the [current walkthrough](README.md) or [search the app documentation](http://localhost:3000/docs). The examples below include optional infrastructure. Check your local configuration before using deployment commands.

## 🚀 Quick Start Commands

### Start Everything Locally

```bash
# Clone repository
git clone https://github.com/ACE713-eng/Threatweave.git
cd Threatweave

# Start all services with Docker Compose
docker compose up -d api frontend

# Check status
docker compose ps

# View logs
docker compose logs -f
```

### Access Applications

```
Backend API:      http://localhost:8000
API Documentation: http://localhost:8000/docs
Frontend:          http://localhost:3000
PostgreSQL:        localhost:5432
Redis:             localhost:6379
Neo4j Browser:     http://localhost:7474
Kafka:             localhost:9092
Nginx:             http://localhost:80
```

### Stop Services

```bash
# Stop all services
docker compose down

# Stop and remove volumes (clean slate)
docker compose down -v

# Stop specific service
docker compose stop api
```

---

## 🔧 Development Commands

### Backend Development

```bash
# Install dependencies
cd backend
pip install -r requirements.txt

# Set DATABASE_URL to a reachable PostgreSQL database before starting the API.

# Run development server (with hot reload)
uvicorn app.main:app --reload --port 8000

# Run tests
python -m pytest tests -v

# Format code
black app/

# Lint code
pylint app/ --fail-under=7.0
```

### Frontend Development

```bash
# Install dependencies
cd frontend
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Preview the production build locally
npm run preview

# Check TypeScript
npm run type-check

# Lint
npm run lint
```

---

## 📊 API Usage Examples

### Register User

```bash
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "email": "admin@example.com",
    "password": "password123",
    "full_name": "Admin User"
  }'
```

### Login

```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "password123"
  }'
```

### Create Log

```bash
curl -X POST http://localhost:8000/api/v1/logs \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "source_ip": "192.168.1.100",
    "event_type": "login",
    "resource": "/api/users",
    "action": "read",
    "result": "success"
  }'
```

### Get Alerts

```bash
curl -X GET "http://localhost:8000/api/v1/alerts?skip=0&limit=10" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Get Dashboard Summary

```bash
curl -X GET http://localhost:8000/api/v1/analytics/dashboard/summary \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 🐳 Docker Commands

### Build Backend Image

```bash
docker build -f Dockerfile.backend -t threatweave-backend:latest .
```

### Run Individual Container

```bash
docker run -d \
  --name threatweave-backend \
  -p 8000:8000 \
  -e DATABASE_URL="postgresql://user:pass@localhost:5432/threatweave" \
  threatweave-backend:latest
```

### View Container Logs

```bash
docker logs -f container_name
docker compose logs -f service_name
```

### Execute Command in Container

```bash
docker compose exec api python -m pytest
docker exec container_name bash
```

---

## 🔐 Security Commands

### Generate JWT Secret

```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

### Hash Password

```bash
python -c "from passlib.context import CryptContext; pwd_context = CryptContext(schemes=['bcrypt']); print(pwd_context.hash('password'))"
```

---

## 📈 Monitoring Commands

### Check Service Health

```bash
# Backend
curl http://localhost:8000/health

# PostgreSQL
docker compose exec postgres pg_isready -U threatweave

# Redis
docker compose exec redis redis-cli ping

# Kafka
docker compose exec kafka kafka-broker-api-versions --bootstrap-server localhost:9092
```

### Database Queries

```bash
# Connect to PostgreSQL
docker compose exec postgres psql -U threatweave -d threatweave

# Common queries
SELECT * FROM users;
SELECT COUNT(*) FROM logs;
SELECT * FROM alerts ORDER BY created_at DESC LIMIT 10;
```

### Neo4j Queries

```bash
# Access Neo4j browser at http://localhost:7474
# Test connection
cypher-shell -a bolt://localhost:7687 -u neo4j -p password "RETURN 1"
```

---

## 🚢 Deployment Commands

### Push to GitHub

```bash
cd /path/to/Threatweave

# Stage all changes
git add .

# Commit
git commit -m "feat: your feature description"

# Push to main (triggers production CI/CD)
git push origin main

# Or push to develop (triggers staging CI/CD)
git push origin develop
```

### Deploy Manually

```bash
# Build image
docker build -f Dockerfile.backend -t threatweave:latest .

# Push to registry
docker tag threatweave:latest myregistry/threatweave:latest
docker push myregistry/threatweave:latest

# Deploy to server
ssh user@server
cd /path/to/deployment
docker pull myregistry/threatweave:latest
docker compose up -d
```

---

## 📋 Git Workflow

### Create Feature Branch

```bash
git checkout -b feature/your-feature-name
```

### Make Changes and Commit

```bash
git add .
git commit -m "feat: description of changes"
```

### Push Feature Branch

```bash
git push origin feature/your-feature-name
```

### Create Pull Request

Go to GitHub and create PR from feature branch to `develop`

### Merge to Main (Production)

After testing on `develop`, merge to `main`:

```bash
git checkout main
git merge develop
git push origin main
```

---

## 🔍 File Structure Reference

```
.
├── backend/
│   ├── app/
│   │   ├── main.py                 # FastAPI app
│   │   ├── core/                   # Config & security
│   │   ├── api/                    # API routes
│   │   ├── services/               # Business logic
│   │   ├── models/                 # Database models
│   │   ├── schemas/                # Pydantic schemas
│   │   ├── db/                     # Database session
│   │   ├── ml/                     # ML modules
│   │   ├── streaming/              # Kafka
│   │   ├── websocket/              # WebSocket
│   │   └── tests/                  # Tests
│   └── requirements.txt            # Dependencies
│
├── frontend/
│   ├── src/pages/                  # React pages
│   ├── components/                 # React components
│   ├── services/                   # API client
│   ├── store/                      # State management
│   ├── styles/                     # CSS
│   ├── package.json                # Dependencies
│   └── tsconfig.json               # TypeScript config
│
├── docker-compose.yml              # Services composition
├── Dockerfile.backend              # Backend image
├── .github/
│   └── workflows/
│       └── ci-cd.yml               # GitHub Actions
├── README.md                       # Project info
├── DEPLOYMENT.md                   # Deployment guide
└── LICENSE                         # MIT License
```

---

## 🎯 Environment Variables Needed

### Backend (.env)

```env
# Database
DATABASE_URL=postgresql://threatweave:password@postgres:5432/threatweave

# Redis
REDIS_URL=redis://redis:6379/0

# Kafka
KAFKA_BOOTSTRAP_SERVERS=kafka:9092

# Neo4j
NEO4J_URI=bolt://neo4j:7687
NEO4J_USERNAME=neo4j
NEO4J_PASSWORD=password

# JWT
JWT_SECRET_KEY=your-secret-key-change-in-production
JWT_ALGORITHM=HS256
JWT_EXPIRATION_HOURS=24

# API
API_HOST=0.0.0.0
API_PORT=8000
DEBUG=False
LOG_LEVEL=INFO
```

### Frontend (.env.local)

```env
VITE_API_URL=http://localhost:8000/api/v1
```

---

## 📞 Troubleshooting

### Port Already in Use

```bash
# Find process using port
lsof -i :8000
# or
netstat -tulpn | grep :8000

# Kill process
kill -9 PID
```

### Docker Compose Issues

```bash
# Rebuild containers
docker compose build --no-cache

# Restart specific service
docker compose restart api

# View detailed logs
docker compose logs --tail=100 api
```

### Database Connection Issues

```bash
# Check if PostgreSQL is running
docker compose exec postgres pg_isready

# Reset database
docker compose exec postgres dropdb -U threatweave threatweave
docker compose exec postgres createdb -U threatweave threatweave
```

---

## 📚 Useful Resources

- **FastAPI Docs**: https://fastapi.tiangolo.com/
- **Vite** — https://vite.dev/guide/
- **Docker Compose**: https://docs.docker.com/compose/
- **SQLAlchemy**: https://docs.sqlalchemy.org/
- **Kafka**: https://kafka.apache.org/documentation/
- **Neo4j**: https://neo4j.com/docs/

---

Generated: March 5, 2026
Version: 1.0.0
