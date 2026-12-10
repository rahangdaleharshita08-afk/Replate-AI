# RePlate AI — Full-Stack Food Waste Prediction & Redistribution Platform

**Tagline:** *Predict Surplus. Rescue Food. Redistribute Hope.*

Production-ready React + TypeScript + Tailwind CSS frontend paired with a **FastAPI + MongoDB Atlas** backend serving `/api/v1/*` and the compiled SPA in production.

## Architecture

- **Frontend (`src/`)**: React 18, TypeScript, Vite, Tailwind CSS, React Hook Form + Zod, Recharts, Axios (`/api/v1`).
- **Backend (`backend/`)**: FastAPI, PyMongo (`mongodb+srv://`), JWT authentication, PBKDF2-SHA256 password hashing, role-based access control (`donor`, `ngo`, `volunteer`, `admin`), automatic demo seeding (`SEED_DEMO_DATA=true`), and static SPA hosting (`dist/`).
- **Deployment**: Multi-stage `Dockerfile`, `render.yaml` (Render Blueprint), and `railway.json` (Railway).

## 1. Configure MongoDB Atlas

Edit `backend/.env` and replace `<db_password>` with your MongoDB Atlas database user password:

```env
MONGODB_URI=mongodb+srv://rahangdaleharshita08_db_user:<db_password>@cluster0.h8qcv00.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0
MONGODB_DB_NAME=replate_ai
JWT_SECRET=replace-with-a-strong-random-secret
SEED_DEMO_DATA=true
```

> In MongoDB Atlas **Network Access**, allow your local IP (for local dev) or `0.0.0.0/0` (for cloud hosting like Render/Railway).

## 2. Run Locally

### Backend (FastAPI + MongoDB)

```bash
pip install -r backend/requirements.txt
cd backend
uvicorn app.main:app --reload --port 8000
```

Verify database health at `http://localhost:8000/api/v1/health`.

### Frontend (Vite)

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

### Seeded Demo Accounts (Password: `ReplateDemo2026!`)

| Role | Email |
| :--- | :--- |
| Donor | `donor@replate.ai` |
| NGO | `ngo@replate.ai` |
| Volunteer | `volunteer@replate.ai` |
| Admin | `admin@replate.ai` |

## 3. Verification & Tests

```bash
# Frontend TypeScript check, production build, and unit tests
npm run typecheck
npm run build
npm test

# Backend API integration tests (uses mongomock)
cd backend
pytest -v
```

## 4. Deploy to Production

### Option A: Render (Blueprint)
1. Push this directory (`ansh pj H`) to GitHub.
2. In Render, choose **New + -> Blueprint** and select the repo (`render.yaml` is pre-configured).
3. Set `MONGODB_URI` in the Render dashboard environment variables.

### Option B: Docker / Railway / Fly.io
Build and run the unified container (builds frontend + serves via FastAPI):

```bash
docker build -t replate-ai .
docker run -p 8000:8000 \
  -e MONGODB_URI="mongodb+srv://rahangdaleharshita08_db_user:<db_password>@cluster0.h8qcv00.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0" \
  -e JWT_SECRET="your-production-secret" \
  replate-ai
```
