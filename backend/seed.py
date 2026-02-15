"""Seed script to initialize demo data."""
import json
from pathlib import Path
from passlib.context import CryptContext
from datetime import datetime, timedelta

DATA_DIR = Path(__file__).parent / "data"
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def create_users():
    """Create demo users for each role."""
    users = [
        {
            "id": 1,
            "name": "Alice Initiator",
            "email": "initiator@demo.com",
            "password_hash": hash_password("demo123"),
            "role": "initiator",
            "department": "IT"
        },
        {
            "id": 2,
            "name": "Bob ProjectManager",
            "email": "pm@demo.com",
            "password_hash": hash_password("demo123"),
            "role": "pm",
            "department": "IT"
        },
        {
            "id": 3,
            "name": "Carol Manager",
            "email": "manager@demo.com",
            "password_hash": hash_password("demo123"),
            "role": "dept_manager",
            "department": "IT"
        },
        {
            "id": 4,
            "name": "David HRManager",
            "email": "hr@demo.com",
            "password_hash": hash_password("demo123"),
            "role": "hr",
            "department": "HR"
        },
        {
            "id": 5,
            "name": "Eve FinanceOfficer",
            "email": "finance@demo.com",
            "password_hash": hash_password("demo123"),
            "role": "finance",
            "department": "Finance"
        },
        {
            "id": 6,
            "name": "Frank EPMOLead",
            "email": "epmo@demo.com",
            "password_hash": hash_password("demo123"),
            "role": "epmo",
            "department": "EPMO"
        },
        {
            "id": 7,
            "name": "Grace QMCChair",
            "email": "qmc@demo.com",
            "password_hash": hash_password("demo123"),
            "role": "qmc",
            "department": "QMC"
        }
    ]
    return users


def create_pids():
    """Create sample PIDs in different stages."""
    now = datetime.utcnow()
    
    pids = [
        # Draft PID
        {
            "id": 1,
            "title": "Cloud Migration Initiative",
            "department": "IT",
            "created_by": 1,
            "status": "draft",
            "current_stage": "draft",
            "created_at": (now - timedelta(days=2)).isoformat() + "Z",
            "updated_at": (now - timedelta(days=1)).isoformat() + "Z",
            "sections": {
                "identification": {
                    "project_name": "Cloud Migration Initiative",
                    "project_code": "CMI-2026-001",
                    "sponsor": "CTO Office",
                    "project_owner": "Alice Initiator",
                    "start_date": "2026-02-01",
                    "end_date": "2026-08-31"
                },
                "overview": {
                    "objectives": "Migrate legacy on-premise infrastructure to cloud-native architecture",
                    "scope": "All customer-facing applications and internal tooling",
                    "benefits": "Reduced operational costs, improved scalability, enhanced security",
                    "deliverables": "Migrated applications, new CI/CD pipeline, monitoring dashboard"
                }
            },
            "section_versions": {"identification": 1, "overview": 1},
            "section_history": {},
            "history": [
                {
                    "stage": "draft",
                    "decision": "created",
                    "by": 1,
                    "at": (now - timedelta(days=2)).isoformat() + "Z",
                    "comment": None
                }
            ],
            "return_to_stage": None
        },
        # Finance Review PID
        {
            "id": 2,
            "title": "ERP Upgrade Project",
            "department": "IT",
            "created_by": 1,
            "status": "finance_review",
            "current_stage": "finance_review",
            "created_at": (now - timedelta(days=10)).isoformat() + "Z",
            "updated_at": (now - timedelta(days=1)).isoformat() + "Z",
            "sections": {
                "identification": {
                    "project_name": "ERP Upgrade Project",
                    "project_code": "ERP-2026-002",
                    "sponsor": "CFO Office",
                    "project_owner": "Alice Initiator",
                    "start_date": "2026-03-01",
                    "end_date": "2026-12-31"
                },
                "overview": {
                    "objectives": "Upgrade ERP system to latest version with enhanced modules",
                    "scope": "Finance, HR, Procurement, and Inventory modules",
                    "benefits": "Improved efficiency, better reporting, compliance with new regulations",
                    "deliverables": "Upgraded ERP, training materials, migration documentation",
                    "resource_plan": "5 internal developers, 3 consultants",
                    "team_size": 8
                },
                "financial": {
                    "budget": 500000,
                    "currency": "USD",
                    "cost_breakdown": {
                        "licenses": 200000,
                        "consulting": 150000,
                        "internal_labor": 100000,
                        "contingency": 50000
                    },
                    "funding_source": "IT Budget FY2026",
                    "roi_estimate": "150% over 3 years"
                },
                "sourcing": {
                    "approach": "Competitive bid for consulting services",
                    "vendor_criteria": "Experience with ERP migrations, certified consultants",
                    "make_vs_buy": "Buy - using vendor's upgrade services"
                }
            },
            "section_versions": {"identification": 2, "overview": 3, "financial": 1, "sourcing": 1},
            "section_history": {},
            "history": [
                {"stage": "draft", "decision": "created", "by": 1, "at": (now - timedelta(days=10)).isoformat() + "Z", "comment": None},
                {"stage": "submitted", "decision": "submitted", "by": 1, "at": (now - timedelta(days=9)).isoformat() + "Z", "comment": None},
                {"stage": "pm_review", "decision": "approved", "by": 2, "at": (now - timedelta(days=7)).isoformat() + "Z", "comment": "Well structured project plan"},
                {"stage": "dept_manager_review", "decision": "approved", "by": 3, "at": (now - timedelta(days=5)).isoformat() + "Z", "comment": "Aligned with department goals"},
                {"stage": "hr_review", "decision": "approved", "by": 4, "at": (now - timedelta(days=3)).isoformat() + "Z", "comment": "Resource plan is feasible"}
            ],
            "return_to_stage": None
        },
        # QMC Review PID
        {
            "id": 3,
            "title": "Customer Portal Redesign",
            "department": "Digital",
            "created_by": 1,
            "status": "qmc_review",
            "current_stage": "qmc_review",
            "created_at": (now - timedelta(days=20)).isoformat() + "Z",
            "updated_at": (now - timedelta(hours=12)).isoformat() + "Z",
            "sections": {
                "identification": {
                    "project_name": "Customer Portal Redesign",
                    "project_code": "CPR-2026-003",
                    "sponsor": "CMO Office",
                    "project_owner": "Alice Initiator",
                    "start_date": "2026-01-15",
                    "end_date": "2026-06-30"
                },
                "overview": {
                    "objectives": "Complete redesign of customer-facing portal with modern UX",
                    "scope": "Portal frontend, mobile app, API layer",
                    "benefits": "Improved customer satisfaction, reduced support tickets, increased self-service",
                    "deliverables": "New portal, mobile apps (iOS/Android), analytics dashboard",
                    "resource_plan": "8 developers, 2 designers, 1 product manager",
                    "team_size": 11,
                    "governance_score": 85,
                    "strategic_alignment": "High - supports digital transformation initiative",
                    "risk_rating": "Medium"
                },
                "financial": {
                    "budget": 750000,
                    "currency": "USD",
                    "cost_breakdown": {
                        "development": 400000,
                        "design": 100000,
                        "infrastructure": 150000,
                        "testing": 50000,
                        "contingency": 50000
                    },
                    "funding_source": "Digital Transformation Fund",
                    "roi_estimate": "200% over 2 years"
                },
                "sourcing": {
                    "approach": "Hybrid - internal development with design agency",
                    "vendor_criteria": "Award-winning UX agency, enterprise experience",
                    "make_vs_buy": "Make with external design support"
                }
            },
            "section_versions": {"identification": 1, "overview": 4, "financial": 2, "sourcing": 2},
            "section_history": {},
            "history": [
                {"stage": "draft", "decision": "created", "by": 1, "at": (now - timedelta(days=20)).isoformat() + "Z", "comment": None},
                {"stage": "submitted", "decision": "submitted", "by": 1, "at": (now - timedelta(days=19)).isoformat() + "Z", "comment": None},
                {"stage": "pm_review", "decision": "approved", "by": 2, "at": (now - timedelta(days=17)).isoformat() + "Z", "comment": "Excellent initiative"},
                {"stage": "dept_manager_review", "decision": "approved", "by": 3, "at": (now - timedelta(days=14)).isoformat() + "Z", "comment": "Approved"},
                {"stage": "hr_review", "decision": "approved", "by": 4, "at": (now - timedelta(days=10)).isoformat() + "Z", "comment": "Team plan approved"},
                {"stage": "finance_review", "decision": "approved", "by": 5, "at": (now - timedelta(days=5)).isoformat() + "Z", "comment": "Budget approved"},
                {"stage": "epmo_review", "decision": "approved", "by": 6, "at": (now - timedelta(days=1)).isoformat() + "Z", "comment": "Strong governance alignment"}
            ],
            "return_to_stage": None
        }
    ]
    return pids


def seed():
    """Initialize all demo data."""
    DATA_DIR.mkdir(exist_ok=True)
    
    # Create users
    users = create_users()
    with open(DATA_DIR / "users.json", "w") as f:
        json.dump(users, f, indent=2)
    print(f"✓ Created {len(users)} demo users")
    
    # Create PIDs
    pids = create_pids()
    with open(DATA_DIR / "pids.json", "w") as f:
        json.dump(pids, f, indent=2)
    print(f"✓ Created {len(pids)} sample PIDs")
    
    # Create empty audit log
    with open(DATA_DIR / "audit.json", "w") as f:
        json.dump([], f, indent=2)
    print("✓ Created empty audit log")
    
    print("\n🎉 Seed data created successfully!")
    print("\nDemo Logins (all use password: demo123):")
    print("-" * 45)
    for user in users:
        print(f"  {user['role']:15} → {user['email']}")
    
    print("\nSample PIDs:")
    print("-" * 45)
    for pid in pids:
        print(f"  {pid['title']:30} → {pid['status']}")


if __name__ == "__main__":
    seed()
