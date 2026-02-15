# Database Migration Guide

This document provides a comprehensive guide for migrating the PID Lifecycle Management application from its current **JSON file-based storage** to a **relational database** (PostgreSQL or SQLite).

---

## Table of Contents

1. [Current Architecture](#current-architecture)  
2. [Why Migrate?](#why-migrate)  
3. [Database Schema](#database-schema)  
4. [Option A: SQLite (Lightweight)](#option-a-sqlite-lightweight)  
5. [Option B: PostgreSQL (Production)](#option-b-postgresql-production)  
6. [Implementation Steps](#implementation-steps)  
7. [Data Migration Script](#data-migration-script)  

---

## Current Architecture

The app currently stores all data as flat JSON files in `backend/data/`:

| File | Contents |
|------|----------|
| `users.json` | User accounts (id, name, email, role, password hash) |
| `pids.json` | PID documents with nested sections, history, and version data |
| `audit.json` | Audit trail events |

All storage logic lives in **`backend/app/store.py`** via the `JSONStore` class, which provides a thread-safe interface using `threading.Lock`.

### Limitations of JSON Storage

- **No concurrent writes** — a single global lock serializes all operations
- **Full file rewrites** — every update reads and rewrites the entire file
- **No indexing** — all lookups are O(n) linear scans
- **No referential integrity** — relationships are implicit
- **Data growth** — files grow unbounded, slowing reads

---

## Why Migrate?

| Concern | JSON Files | Relational DB |
|---------|-----------|---------------|
| Concurrent users | ❌ Single lock | ✅ Row-level locking |
| Query performance | ❌ Linear scan | ✅ Indexed queries |
| Data integrity | ❌ No constraints | ✅ Foreign keys, constraints |
| Scalability | ❌ Memory-bound | ✅ Handles large datasets |
| Backup/recovery | ❌ Manual | ✅ Built-in tools |
| Transactions | ❌ None | ✅ ACID compliance |

---

## Database Schema

### Entity Relationship Diagram

```
┌──────────────┐       ┌──────────────────┐       ┌──────────────────┐
│    users     │       │      pids        │       │   pid_sections   │
├──────────────┤       ├──────────────────┤       ├──────────────────┤
│ id (PK)      │◄──────│ created_by (FK)  │       │ id (PK)          │
│ name         │       │ id (PK)          │◄──────│ pid_id (FK)      │
│ email (UQ)   │       │ title            │       │ section_key      │
│ password     │       │ department       │       │ data (JSONB)     │
│ role         │       │ status           │       │ version          │
│ department   │       │ current_stage    │       │ updated_at       │
│ created_at   │       │ return_to_stage  │       └──────────────────┘
└──────────────┘       │ created_at       │
                       │ updated_at       │       ┌──────────────────┐
                       └──────────────────┘       │ pid_history      │
                                                  ├──────────────────┤
                       ┌──────────────────┐       │ id (PK)          │
                       │  audit_events    │       │ pid_id (FK)      │
                       ├──────────────────┤       │ stage            │
                       │ id (PK)          │       │ decision         │
                       │ pid_id (FK)      │       │ by_user_id (FK)  │
                       │ user_id (FK)     │       │ comment          │
                       │ action           │       │ created_at       │
                       │ details (JSONB)  │       └──────────────────┘
                       │ created_at       │
                       └──────────────────┘       ┌──────────────────────┐
                                                  │ section_history      │
                                                  ├──────────────────────┤
                                                  │ id (PK)              │
                                                  │ pid_id (FK)          │
                                                  │ section_key          │
                                                  │ version              │
                                                  │ data (JSONB)         │
                                                  │ created_at           │
                                                  └──────────────────────┘
```

### SQL Schema (PostgreSQL)

```sql
-- Users table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN (
        'initiator', 'pm', 'dept_manager', 'hr', 'finance', 'epmo', 'qmc'
    )),
    department VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- PIDs table
CREATE TABLE pids (
    id SERIAL PRIMARY KEY,
    title VARCHAR(500) NOT NULL,
    department VARCHAR(255) NOT NULL,
    created_by INTEGER NOT NULL REFERENCES users(id),
    status VARCHAR(50) NOT NULL DEFAULT 'draft' CHECK (status IN (
        'draft', 'submitted', 'pm_review', 'dept_manager_review',
        'hr_review', 'finance_review', 'epmo_review', 'qmc_review',
        'approved', 'rejected', 'changes_requested'
    )),
    current_stage VARCHAR(50) NOT NULL DEFAULT 'draft',
    return_to_stage VARCHAR(50),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- PID Sections (uses JSONB for flexible section data)
CREATE TABLE pid_sections (
    id SERIAL PRIMARY KEY,
    pid_id INTEGER NOT NULL REFERENCES pids(id) ON DELETE CASCADE,
    section_key VARCHAR(100) NOT NULL,
    data JSONB NOT NULL DEFAULT '{}',
    version INTEGER NOT NULL DEFAULT 1,
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(pid_id, section_key)
);

-- Section version history
CREATE TABLE section_history (
    id SERIAL PRIMARY KEY,
    pid_id INTEGER NOT NULL REFERENCES pids(id) ON DELETE CASCADE,
    section_key VARCHAR(100) NOT NULL,
    version INTEGER NOT NULL,
    data JSONB NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Workflow history
CREATE TABLE pid_history (
    id SERIAL PRIMARY KEY,
    pid_id INTEGER NOT NULL REFERENCES pids(id) ON DELETE CASCADE,
    stage VARCHAR(50) NOT NULL,
    decision VARCHAR(50) NOT NULL CHECK (decision IN (
        'created', 'submitted', 'approved', 'rejected',
        'changes_requested', 'resubmitted', 'updated'
    )),
    by_user_id INTEGER NOT NULL REFERENCES users(id),
    comment TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Audit trail
CREATE TABLE audit_events (
    id SERIAL PRIMARY KEY,
    pid_id INTEGER REFERENCES pids(id) ON DELETE SET NULL,
    user_id INTEGER REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    details JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for common queries
CREATE INDEX idx_pids_status ON pids(status);
CREATE INDEX idx_pids_created_by ON pids(created_by);
CREATE INDEX idx_pids_department ON pids(department);
CREATE INDEX idx_pid_sections_pid ON pid_sections(pid_id);
CREATE INDEX idx_pid_history_pid ON pid_history(pid_id);
CREATE INDEX idx_audit_pid ON audit_events(pid_id);
CREATE INDEX idx_audit_user ON audit_events(user_id);
```

### SQL Schema (SQLite)

```sql
-- Same structure but with SQLite-compatible types
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL,
    department TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE pids (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    department TEXT NOT NULL,
    created_by INTEGER NOT NULL REFERENCES users(id),
    status TEXT NOT NULL DEFAULT 'draft',
    current_stage TEXT NOT NULL DEFAULT 'draft',
    return_to_stage TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE pid_sections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pid_id INTEGER NOT NULL REFERENCES pids(id) ON DELETE CASCADE,
    section_key TEXT NOT NULL,
    data TEXT NOT NULL DEFAULT '{}',  -- JSON stored as text
    version INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT DEFAULT (datetime('now')),
    UNIQUE(pid_id, section_key)
);

CREATE TABLE section_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pid_id INTEGER NOT NULL REFERENCES pids(id) ON DELETE CASCADE,
    section_key TEXT NOT NULL,
    version INTEGER NOT NULL,
    data TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE pid_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pid_id INTEGER NOT NULL REFERENCES pids(id) ON DELETE CASCADE,
    stage TEXT NOT NULL,
    decision TEXT NOT NULL,
    by_user_id INTEGER NOT NULL REFERENCES users(id),
    comment TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE audit_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pid_id INTEGER REFERENCES pids(id) ON DELETE SET NULL,
    user_id INTEGER REFERENCES users(id),
    action TEXT NOT NULL,
    details TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now'))
);
```

---

## Option A: SQLite (Lightweight)

Best for single-server deployments and small teams. **Zero configuration**, ships with Python.

### Setup

1. Add dependency:
   ```
   # requirements.txt (add)
   sqlalchemy==2.0.25
   aiosqlite==0.19.0
   ```

2. Add config:
   ```env
   # .env
   DATABASE_URL=sqlite:///./data/pid.db
   ```

3. Create `backend/app/database.py`:
   ```python
   from sqlalchemy import create_engine
   from sqlalchemy.orm import sessionmaker, declarative_base
   from .config import settings

   engine = create_engine(
       settings.database_url,
       connect_args={"check_same_thread": False}  # SQLite only
   )
   SessionLocal = sessionmaker(bind=engine)
   Base = declarative_base()

   def get_db():
       db = SessionLocal()
       try:
           yield db
       finally:
           db.close()
   ```

---

## Option B: PostgreSQL (Production)

Best for multi-server deployments, high concurrency, and enterprise use.

### Setup

1. Add dependencies:
   ```
   # requirements.txt (add)
   sqlalchemy==2.0.25
   psycopg2-binary==2.9.9
   alembic==1.13.1
   ```

2. Add config:
   ```env
   # .env
   DATABASE_URL=postgresql://pid_user:password@localhost:5432/pid_db
   ```

3. Create the database:
   ```bash
   sudo -u postgres psql -c "CREATE USER pid_user WITH PASSWORD 'password';"
   sudo -u postgres psql -c "CREATE DATABASE pid_db OWNER pid_user;"
   ```

---

## Implementation Steps

### Step 1: Create SQLAlchemy Models

Create `backend/app/db_models.py`:

```python
"""SQLAlchemy ORM models."""
from sqlalchemy import (
    Column, Integer, String, Text, DateTime, ForeignKey, JSON, UniqueConstraint
)
from sqlalchemy.orm import relationship
from datetime import datetime

# Import Base from your database module
from .database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False)
    department = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    pids = relationship("PID", back_populates="creator")


class PID(Base):
    __tablename__ = "pids"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False)
    department = Column(String(255), nullable=False)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    status = Column(String(50), nullable=False, default="draft")
    current_stage = Column(String(50), nullable=False, default="draft")
    return_to_stage = Column(String(50), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    creator = relationship("User", back_populates="pids")
    sections = relationship("PIDSection", back_populates="pid", cascade="all, delete-orphan")
    history = relationship("PIDHistory", back_populates="pid", cascade="all, delete-orphan")


class PIDSection(Base):
    __tablename__ = "pid_sections"
    __table_args__ = (UniqueConstraint("pid_id", "section_key"),)

    id = Column(Integer, primary_key=True, index=True)
    pid_id = Column(Integer, ForeignKey("pids.id", ondelete="CASCADE"), nullable=False)
    section_key = Column(String(100), nullable=False)
    data = Column(JSON, nullable=False, default=dict)
    version = Column(Integer, nullable=False, default=1)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    pid = relationship("PID", back_populates="sections")


class SectionHistory(Base):
    __tablename__ = "section_history"

    id = Column(Integer, primary_key=True, index=True)
    pid_id = Column(Integer, ForeignKey("pids.id", ondelete="CASCADE"), nullable=False)
    section_key = Column(String(100), nullable=False)
    version = Column(Integer, nullable=False)
    data = Column(JSON, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class PIDHistory(Base):
    __tablename__ = "pid_history"

    id = Column(Integer, primary_key=True, index=True)
    pid_id = Column(Integer, ForeignKey("pids.id", ondelete="CASCADE"), nullable=False)
    stage = Column(String(50), nullable=False)
    decision = Column(String(50), nullable=False)
    by_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    comment = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    pid = relationship("PID", back_populates="history")
    user = relationship("User")


class AuditEvent(Base):
    __tablename__ = "audit_events"

    id = Column(Integer, primary_key=True, index=True)
    pid_id = Column(Integer, ForeignKey("pids.id", ondelete="SET NULL"), nullable=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action = Column(String(100), nullable=False)
    details = Column(JSON, default=dict)
    created_at = Column(DateTime, default=datetime.utcnow)
```

### Step 2: Create a Database-Backed Store

Create `backend/app/db_store.py` — a drop-in replacement for `store.py`:

```python
"""Database-backed storage (replaces JSONStore)."""
from sqlalchemy.orm import Session
from typing import List, Dict, Any, Optional
from datetime import datetime

from .db_models import User, PID, PIDSection, SectionHistory, PIDHistory, AuditEvent


class DBStore:
    """Database-backed store with same interface as JSONStore."""

    def __init__(self, session_factory):
        self._session_factory = session_factory

    def _get_session(self) -> Session:
        return self._session_factory()

    # ---------- User operations ----------

    def get_users(self) -> List[Dict[str, Any]]:
        with self._get_session() as session:
            users = session.query(User).all()
            return [self._user_to_dict(u) for u in users]

    def get_user_by_id(self, user_id: int) -> Optional[Dict[str, Any]]:
        with self._get_session() as session:
            user = session.query(User).filter(User.id == user_id).first()
            return self._user_to_dict(user) if user else None

    def get_user_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        with self._get_session() as session:
            user = session.query(User).filter(User.email == email).first()
            return self._user_to_dict(user) if user else None

    def get_user_by_role(self, role: str) -> Optional[Dict[str, Any]]:
        with self._get_session() as session:
            user = session.query(User).filter(User.role == role).first()
            return self._user_to_dict(user) if user else None

    # ---------- PID operations ----------

    def get_pids(self) -> List[Dict[str, Any]]:
        with self._get_session() as session:
            pids = session.query(PID).all()
            return [self._pid_to_dict(p, session) for p in pids]

    def get_pid_by_id(self, pid_id: int) -> Optional[Dict[str, Any]]:
        with self._get_session() as session:
            pid = session.query(PID).filter(PID.id == pid_id).first()
            return self._pid_to_dict(pid, session) if pid else None

    def create_pid(self, pid_data: Dict[str, Any]) -> Dict[str, Any]:
        with self._get_session() as session:
            pid = PID(
                title=pid_data["title"],
                department=pid_data["department"],
                created_by=pid_data["created_by"],
                status=pid_data.get("status", "draft"),
                current_stage=pid_data.get("current_stage", "draft"),
            )
            session.add(pid)
            session.commit()
            session.refresh(pid)
            return self._pid_to_dict(pid, session)

    def update_pid(self, pid_id: int, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        with self._get_session() as session:
            pid = session.query(PID).filter(PID.id == pid_id).first()
            if not pid:
                return None
            for key, value in updates.items():
                if hasattr(pid, key) and key not in ("id", "sections", "history"):
                    setattr(pid, key, value)
            pid.updated_at = datetime.utcnow()
            session.commit()
            session.refresh(pid)
            return self._pid_to_dict(pid, session)

    # ... (remaining methods follow the same pattern)

    # ---------- Helpers ----------

    @staticmethod
    def _user_to_dict(user: User) -> Dict[str, Any]:
        return {
            "id": user.id, "name": user.name, "email": user.email,
            "password": user.password, "role": user.role, "department": user.department,
        }

    @staticmethod
    def _pid_to_dict(pid: PID, session: Session) -> Dict[str, Any]:
        sections = {s.section_key: s.data for s in pid.sections}
        versions = {s.section_key: s.version for s in pid.sections}
        history = [
            {"stage": h.stage, "decision": h.decision, "by": h.by_user_id,
             "comment": h.comment, "at": h.created_at.isoformat() + "Z"}
            for h in pid.history
        ]
        return {
            "id": pid.id, "title": pid.title, "department": pid.department,
            "created_by": pid.created_by, "status": pid.status,
            "current_stage": pid.current_stage, "return_to_stage": pid.return_to_stage,
            "created_at": pid.created_at.isoformat() + "Z",
            "updated_at": pid.updated_at.isoformat() + "Z",
            "sections": sections, "section_versions": versions, "history": history,
        }
```

### Step 3: Swap the Store

In `backend/app/main.py`, change one import:

```diff
-from .store import store
+# Option 1: Keep JSON (default)
+# from .store import store
+
+# Option 2: Use database
+from .database import SessionLocal
+from .db_store import DBStore
+store = DBStore(SessionLocal)
```

> [!TIP]
> Because `DBStore` implements the **same interface** as `JSONStore`, no other code changes are needed in `main.py`.

### Step 4: Initialize the Database

```bash
cd backend
source venv/bin/activate

# Create all tables
python -c "
from app.database import engine, Base
from app.db_models import *
Base.metadata.create_all(bind=engine)
print('Tables created successfully!')
"
```

### Step 5: Set Up Alembic (Optional — for Production Migrations)

```bash
pip install alembic
alembic init alembic

# Edit alembic.ini: set sqlalchemy.url
# Edit alembic/env.py: import your Base and models

alembic revision --autogenerate -m "initial schema"
alembic upgrade head
```

---

## Data Migration Script

Use this script to migrate existing JSON data into the database:

```python
"""Migrate data from JSON files to database."""
import json
from pathlib import Path
from datetime import datetime
from app.database import SessionLocal, engine, Base
from app.db_models import User, PID, PIDSection, SectionHistory, PIDHistory, AuditEvent

DATA_DIR = Path(__file__).parent / "data"


def migrate():
    # Create tables
    Base.metadata.create_all(bind=engine)
    session = SessionLocal()

    try:
        # 1. Migrate users
        print("Migrating users...")
        with open(DATA_DIR / "users.json") as f:
            users = json.load(f)
        for u in users:
            session.add(User(
                id=u["id"], name=u["name"], email=u["email"],
                password=u["password"], role=u["role"], department=u["department"],
            ))
        session.commit()
        print(f"  ✓ {len(users)} users migrated")

        # 2. Migrate PIDs
        print("Migrating PIDs...")
        with open(DATA_DIR / "pids.json") as f:
            pids = json.load(f)
        for p in pids:
            pid = PID(
                id=p["id"], title=p["title"], department=p["department"],
                created_by=p["created_by"], status=p["status"],
                current_stage=p["current_stage"],
                return_to_stage=p.get("return_to_stage"),
                created_at=datetime.fromisoformat(p["created_at"].rstrip("Z")),
                updated_at=datetime.fromisoformat(p["updated_at"].rstrip("Z")),
            )
            session.add(pid)
            session.commit()

            # Migrate sections
            for key, data in p.get("sections", {}).items():
                session.add(PIDSection(
                    pid_id=pid.id, section_key=key, data=data,
                    version=p.get("section_versions", {}).get(key, 1),
                ))

            # Migrate section history
            for key, versions in p.get("section_history", {}).items():
                for v in versions:
                    session.add(SectionHistory(
                        pid_id=pid.id, section_key=key,
                        version=v["version"], data=v["data"],
                        created_at=datetime.fromisoformat(v["at"].rstrip("Z")),
                    ))

            # Migrate workflow history
            for h in p.get("history", []):
                session.add(PIDHistory(
                    pid_id=pid.id, stage=h["stage"], decision=h["decision"],
                    by_user_id=h["by"], comment=h.get("comment"),
                    created_at=datetime.fromisoformat(h["at"].rstrip("Z")),
                ))

            session.commit()
        print(f"  ✓ {len(pids)} PIDs migrated")

        # 3. Migrate audit events
        print("Migrating audit events...")
        with open(DATA_DIR / "audit.json") as f:
            events = json.load(f)
        for e in events:
            session.add(AuditEvent(
                id=e["id"], pid_id=e.get("pid_id"), user_id=e.get("user_id"),
                action=e.get("action", "unknown"), details=e.get("details", {}),
                created_at=datetime.fromisoformat(e["at"].rstrip("Z")),
            ))
        session.commit()
        print(f"  ✓ {len(events)} audit events migrated")

        print("\n✅ Migration complete!")

    except Exception as ex:
        session.rollback()
        print(f"\n❌ Migration failed: {ex}")
        raise
    finally:
        session.close()


if __name__ == "__main__":
    migrate()
```

Run:
```bash
cd backend
source venv/bin/activate
python migrate_to_db.py
```

---

## Quick Reference: Switching Storage Backends

| Backend | Config | When to Use |
|---------|--------|-------------|
| **JSON files** (default) | No config needed | Development, demos, PoC |
| **SQLite** | `DATABASE_URL=sqlite:///./data/pid.db` | Small teams, single server |
| **PostgreSQL** | `DATABASE_URL=postgresql://user:pass@host/db` | Production, multi-server |

> [!NOTE]
> The application's **workflow engine**, **RBAC system**, **AI services**, and **frontend** require **zero changes** regardless of which storage backend you choose. Only the store layer is affected.
