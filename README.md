# PID Lifecycle Management

A **Project Initiation Document (PID) lifecycle management** tool with multi-tab forms, role-based access control, multi-stage approval workflow, dashboards, and AI-powered features.

Built with **FastAPI** (Python) and **React + TypeScript** (Vite).

---

## 📑 Table of Contents

- [Features](#-features)
- [Architecture](#-architecture)
- [Quick Start](#-quick-start)
- [Demo Logins](#-demo-logins)
- [Demo Workflow](#-demo-workflow)
- [API Reference](#-api-reference)
- [Configuration](#-configuration)
- [Testing](#-testing)
- [Database Migration](#-database-migration)
- [Deployment](#-deployment)
- [License](#-license)

---

## ✨ Features

### Multi-Tab PID Forms
- **Identification** — Project name, code, sponsor, dates
- **Overview** — Objectives, scope, benefits, deliverables
- **Financial** — Budget, funding, ROI (Finance-editable)
- **Sourcing** — Procurement approach, vendor criteria
- **Workflow** — Timeline visualization, approval history

### Role-Based Access Control (RBAC)
- 7 distinct roles with granular permissions
- Backend enforces access with HTTP 403 errors
- Frontend dynamically hides/disables fields per role
- Field-level permission control (e.g., HR can only edit resource plan fields)

### Multi-Stage Approval Workflow

```
Draft → Submitted → PM Review → Dept Manager → HR → Finance → EPMO → QMC → Approved
                                       ↑                                       │
                                       └───────── Changes Requested ←──────────┘
```

Each reviewer can **approve**, **reject**, or **request changes** at their stage.

### Dashboard & Tasks
- KPI cards: total PIDs, pending tasks, stuck items, average cycle time
- "My Tasks" — actionable pending approvals
- "My Created PIDs" — initiator's own PIDs

### AI Assistant (Optional)
- **Draft Generation** — Generate section content from a brief
- **Completeness Check** — Identify missing/inconsistent data
- **Approver Summary** — Executive summary for decision makers
- **Change Summary** — Diff between section versions
- **Chat Assistant** — Context-aware conversational AI

---

## 🏗️ Architecture

```
pid/
├── backend/
│   ├── app/
│   │   ├── main.py           # FastAPI routes (Auth, PID, Workflow, AI, Chat)
│   │   ├── config.py         # Environment settings
│   │   ├── store.py          # JSON file storage
│   │   ├── models.py         # Pydantic request/response schemas
│   │   ├── auth.py           # JWT authentication
│   │   ├── workflow.py       # Approval state machine
│   │   ├── rbac.py           # Role-based permission checks
│   │   ├── ai_service.py     # LLM integration (Kimi/Moonshot)
│   │   └── chat_service.py   # AI chat assistant
│   ├── data/                 # JSON data files (runtime)
│   ├── tests/                # Unit tests
│   ├── seed.py               # Demo data generator
│   └── requirements.txt
│
├── frontend/
│   └── src/
│       ├── App.tsx            # Routing
│       ├── api.ts             # Axios API client
│       ├── AuthContext.tsx    # Auth state management
│       ├── theme.ts           # Material UI theme
│       ├── types.ts           # TypeScript type definitions
│       ├── pages/
│       │   ├── Login.tsx       # Login with demo role quick-select
│       │   ├── Dashboard.tsx   # KPI dashboard
│       │   ├── PIDList.tsx     # Filterable PID list
│       │   └── PIDWorkspace.tsx # Multi-tab PID editor
│       └── components/
│           ├── Layout.tsx        # App shell & navigation
│           ├── ApprovalPanel.tsx  # Approve/Reject/Request Changes UI
│           ├── Timeline.tsx      # Visual workflow timeline
│           └── ChatWindow.tsx    # AI chat window
│
├── docs/
│   └── DATABASE_MIGRATION.md  # Guide for switching to PostgreSQL/SQLite
├── start_production.sh        # Production startup script
└── README.md
```

### Data Storage

By default, the app uses **JSON files** — no database needed:

| File | Contents |
|------|----------|
| `data/users.json` | User accounts and password hashes |
| `data/pids.json` | PIDs with nested sections, history, versions |
| `data/audit.json` | Complete audit trail |

> **Want a real database?** See [Database Migration](#-database-migration) below.

### Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python 3.9+ / FastAPI / Uvicorn |
| Frontend | React 18 / TypeScript / Vite |
| UI Library | Material UI 5 |
| Auth | JWT (python-jose) |
| AI | OpenAI-compatible API (Kimi/Moonshot) |
| Storage | JSON files (default) or PostgreSQL/SQLite |

---

## 🚀 Quick Start

### Prerequisites
- Python 3.9+
- Node.js 18+

### Backend

```bash
cd backend

# Create & activate virtual environment
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your settings (see Configuration section)

# Seed demo data
python seed.py

# Start backend
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## 🔐 Demo Logins

All demo users use password: **`demo123`**

| Role | Email | Permissions |
|------|-------|-------------|
| Initiator | initiator@demo.com | Create PIDs, edit drafts, resubmit |
| PM | pm@demo.com | Edit overview/sourcing, approve at PM stage |
| Dept Manager | manager@demo.com | Approve at Department Manager stage |
| HR | hr@demo.com | Edit resource plan fields, approve at HR stage |
| Finance | finance@demo.com | Edit financial tab, approve at Finance stage |
| EPMO | epmo@demo.com | Edit governance fields, approve at EPMO stage |
| QMC | qmc@demo.com | Final approval (read-only) |

---

## 🎯 Demo Workflow

1. **Login as Initiator** → Create a new PID → Fill in all tabs → **Submit**
2. **Login as PM** → Open from "My Tasks" → Review → **Approve**
3. **Login as Dept Manager** → Review → **Approve**
4. **Login as HR** → Edit resource plan → **Approve**
5. **Login as Finance** → Review budget → Try **Request Changes**
6. **Login as Initiator** → Make edits → **Resubmit**
7. Continue through **EPMO → QMC → Final Approval**

---

## 📡 API Reference

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/auth/login` | Email/password login |
| `POST` | `/auth/demo-login` | Quick demo role login |
| `GET` | `/auth/me` | Get current user |

### PID Management
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/pids` | List PIDs (supports `?status=`, `?department=`, `?created_by=`) |
| `POST` | `/pids` | Create new PID (draft) |
| `GET` | `/pids/:id` | Get PID by ID |
| `PATCH` | `/pids/:id` | Update PID metadata |

### PID Sections
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/pids/:id/sections/:key` | Get section data |
| `PUT` | `/pids/:id/sections/:key` | Update section (RBAC-enforced) |

### Workflow Actions
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/pids/:id/submit` | Submit for review |
| `POST` | `/pids/:id/approve` | Approve at current stage |
| `POST` | `/pids/:id/reject` | Reject (reason required) |
| `POST` | `/pids/:id/request-changes` | Request changes (sent back to initiator) |
| `POST` | `/pids/:id/resubmit` | Resubmit after changes |
| `GET` | `/pids/:id/history` | Full approval history |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/tasks/my` | Pending tasks for current user |
| `GET` | `/dashboard/stats` | KPI statistics |
| `GET` | `/dashboard/my-pids` | User's own PIDs |

### AI Features
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/ai/draft` | Generate section content |
| `POST` | `/ai/check` | Completeness check |
| `POST` | `/ai/summary` | Executive summary |
| `POST` | `/ai/changes` | Version diff summary |
| `GET` | `/ai/status` | Check if AI is enabled |
| `POST` | `/chat` | AI chat message |

---

## ⚙️ Configuration

Create a `.env` file in the `backend/` directory:

```env
# JWT Authentication
JWT_SECRET=your-secret-key-change-me
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=1440

# AI Features (optional — app works without these)
AI_ENABLED=true
KIMI_API_KEY=your-kimi-api-key
KIMI_BASE_URL=https://api.moonshot.cn/v1
KIMI_MODEL=moonshot-v1-128k
```

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `JWT_SECRET` | Yes | — | Secret key for JWT signing |
| `JWT_ALGORITHM` | No | `HS256` | JWT algorithm |
| `JWT_EXPIRE_MINUTES` | No | `1440` | Token lifetime (24h) |
| `AI_ENABLED` | No | `false` | Enable/disable AI features |
| `KIMI_API_KEY` | If AI enabled | — | API key for LLM provider |
| `KIMI_BASE_URL` | If AI enabled | — | LLM API endpoint |
| `KIMI_MODEL` | If AI enabled | — | Model name |

---

## 🧪 Testing

```bash
cd backend
source venv/bin/activate

# Run all tests
pytest tests/ -v

# Run specific test suites
pytest tests/test_workflow.py -v    # Workflow state machine
pytest tests/test_rbac.py -v        # RBAC permissions
```

---

## 🗄️ Database Migration

The application ships with JSON file storage for simplicity, but can be migrated to a relational database for production use.

**Full guide:** [docs/DATABASE_MIGRATION.md](docs/DATABASE_MIGRATION.md)

### Quick Summary

| Backend | Best For | Setup |
|---------|----------|-------|
| **JSON files** (default) | Demos, development | No setup required |
| **SQLite** | Small teams, single server | Add `sqlalchemy` + `aiosqlite` |
| **PostgreSQL** | Production, high concurrency | Add `sqlalchemy` + `psycopg2` + `alembic` |

The migration guide includes:
- Complete SQL schemas for both PostgreSQL and SQLite
- SQLAlchemy ORM models (drop-in replacement)
- Data migration script from JSON to database
- Alembic setup instructions for schema versioning

---

## 🚀 Deployment

### Quick Production Start

```bash
chmod +x start_production.sh
./start_production.sh
```

This will:
1. Start the backend on port **8080**
2. Build and serve the frontend on port **3000**

### Manual Production Setup

```bash
# Backend
cd backend
source venv/bin/activate
nohup uvicorn app.main:app --host 0.0.0.0 --port 8080 > backend.log 2>&1 &

# Frontend
cd frontend
npm run build
npx serve -s dist -l 80
```

### Environment Considerations
- Set a strong `JWT_SECRET` in production
- Configure CORS origins in `main.py` (currently allows all origins)
- Set up a reverse proxy (nginx) for HTTPS
- Consider database migration for production workloads

---

## 📄 License

MIT — For demonstration purposes only.
