# Base de Batos 🕵🏻‍♂️ — Management System for the Automatic Generation of Workout Plans

> Capstone Project for **Databases II** and **Software Engineering**  
> Academic Year 2026–2027 | Major: Computer Science | University of Havana  
> Status: **In development** 🚧

---

## 📑 Table of Contents

- [Project Description](#-project-description)
- [Team](#-team)
- [Objectives](#-objectives)
- [Key Features](#-key-features)
- [Current Implementation Status](#-current-implementation-status)
- [Project Architecture](#-project-architecture)
- [Architecture & Technologies](#-architecture--technologies)
- [Requirements](#-requirements)
- [Installation and Execution](#-installation-and-execution)
- [Testing](#-testing)
- [Repository Structure](#-repository-structure)
- [Documentation](#-documentation)
- [Bibliography](#-bibliography)
- [License](#-license)
- [Contact](#-contact)

---

## 📌 Project Description

This project consists of a **web application** for the **management and automatic generation of workout plans** in a gym. The system must manage:

- Available exercises.
- Training programs.
- Muscle groups and exercise types.
- Trainers responsible for creating and validating routines.
- Clients who execute these routines.
- Workout sessions and progress tracking reports.

Routines must dynamically adapt to parameters such as intensity levels, exercise types, and muscle group distribution throughout the training cycle. Furthermore, the system must support automatic routine generation, review and validation by the room chief, assignment to clients, and logging of each completed workout session.

This project is developed jointly for **Databases II** and **Software Engineering**, maintaining the logical coherence required by each subject while preventing duplicated effort.

---

## 👥 Team

**Team Name:** Base de Batos 🕵🏻‍♂️

| Member | Group | Telegram | GitHub |
|--------|-------|----------|--------|
| Bryan Ernesto Moya Aquino | C312 | [@BM0ya](https://t.me/BM0ya) | [el-M0ya](https://github.com/el-M0ya) |
| Héctor Duarte Vázquez | C311 | [@hduartev](https://t.me/hduartev) | [HectorDuarte911](https://github.com/HectorDuarte911) |
| Fabio Hernández Piloto | C311 | [@FabioPilot](https://t.me/FabioPilot) | [Fabio-Pilot](https://github.com/Fabio-Pilot) |
| Gabriel Pérez Suárez | C312 | [@GabrielPS1016](https://t.me/GabrielPS1016) | [GaboPS1016](https://github.com/GaboPS1016) |
| Alex Leonardo Cuervo Grillo | C311 | [@cuervogrillo](https://t.me/cuervogrillo) | [AlexCuervo](https://github.com/AlexCuervo) |
| Alejandro Lopez Castro | C312 | [@AlejandroL04](https://t.me/AlejandroL04) | [Kaik0405](https://github.com/Kaik0405) |

**Repository:** `https://github.com/el-M0ya/Base_de_Batos`

---

## 🎯 Objectives

- Consolidate and expand essential concepts, methods, and tools covered in **Databases I**.
- Design, implement, re-engineer, and/or maintain a modern **Database System** following state-of-the-art standards.
- Develop an application allowing end users to interact and exchange information effectively through an intuitive interface.
- Apply **Software Engineering** best practices: version control, planning, decoupled architecture, unit testing, and design patterns.
- Work effectively in multidisciplinary teams by integrating complex requirements into a unified joint project.

---

## ⚙️ Key Features

### Administrator
- Prevent duplicate exercise entries.
- Prevent duplicate routine assignments to clients.
- Manage users, roles, and access permissions.

### Trainer
- Add new exercises to the existing exercise bank.
- Categorize exercises by muscle group and type (strength, cardio, or flexibility).
- Assign intensity levels (low, medium, or high).
- Automatically generate routines based on selected exercises.
- View routines created by other trainers assigned to the same training program.
- View and monitor client progress reports.

### Room Chief
- Review and approve generated routines.
- Request the generation or adjustment of a routine based on specific criteria.
- Log observations, feedback, and validation timestamps.

### Client
- Access assigned workout routines.
- Log each executed training session.
- Track personal progress reports.
- Request virtual routine adjustments and designate the trainer responsible for the revision.

### System
- Automatically generate routines based on configurable constraints: exercise proportion by type, muscle group coverage, total number of exercises, intensity levels, etc.
- Store the variable block structure of each routine (warm-up, circuits, sets, rest intervals).
- Guarantee immediate availability of the client's active routine during workouts.
- Generate comprehensive reports:
  1. List of automatically generated routines for a given program.
  2. Most utilized exercises in finalized routines, categorized by intensity and muscle group.
  3. Routines validated by a specific reviewer, complete with timestamps and review notes.
  4. Client performance reports per routine, including intensity distribution and completion rates.
  5. Program-to-program routine comparison to verify muscle group and intensity balance.
  6. Correlation analysis between intensity level and average performance, including the top 10 exercises with the highest drop-out rates and manual adjustment history.
- Export all generated data and reports to **PDF** format.
- Support multi-column sorting on all data views.

---

## ✅ Current Implementation Status

The repository already contains the main project baseline and a significant part of the application.

### Database
- Versioned PostgreSQL SQL scripts in `backend/database/scripts/` for identity/sites, catalogs/programs, exercises/authorisations/enrolments, routines/structure, validations/assignments/sessions/adjustments, integrity constraints, consistency triggers, seeds, and incremental schema updates.
- Physical schema documented in `docs/database/`, including the 21-relation design plus `routine_structure` (JSONB) and PostgreSQL as the system of record.
- Docker Compose configuration for PostgreSQL 17 and Redis 8.

### Backend
- FastAPI application with Clean Architecture layers (`domain`, `application`, `adapters`, `infrastructure`).
- Direct PostgreSQL access with `psycopg` and request-scoped transaction management (no ORM, no migration framework).
- JWT-based authentication and role/capability authorization dependencies.
- Implemented use cases and API routes for:
  - Authentication and user management.
  - Sites, muscle groups, exercise types/catalogs, and exercises.
  - Training programs, program-muscle-group coverage, and trainer authorisations.
  - Client enrolments.
  - Routine generation, consultation, review/validation history, replacement, and assignment.
  - Client active-routine consultation.
  - Training session registration, listing, and resolution.
  - Informational and performance reports.
- Unit and integration test suites under `backend/tests/`.
- **Acceptance and regression test suites** under `backend/tests/acceptance/` covering all 4 user profiles and business rules.
- **Reproducible test data loading** via `backend/scripts/load_test_data.py` with safety guard for `_test` databases.
- **Backend CI pipeline** (GitHub Actions) with quality, integration, SQL validation, and e2e API jobs.

### Frontend
- React + TypeScript + Vite SPA with feature-based modules.
- Authenticated application shell, route guards, and API integration through a shared HTTP client.
- Feature areas for auth/landing, users, sites, muscle groups, training programs, exercises, routine generation/review/assignment/consultation, active routine, adjustments, and reports.
- Mock/demo support (`VITE_API_MODE=mock`) and automated tests with Vitest + Testing Library.
- **Static demo deployment** to GitHub Pages with simulated data and visible disclaimer.

---

## 🏛️ Project Architecture

The project is a monorepo that separates frontend, backend, database scripts, and documentation.

```text
React SPA (frontend)
    -> HTTP/JSON (/api/v1)
FastAPI adapters (backend)
    -> Application use cases
    -> Domain rules and contracts
    -> Infrastructure SQL repositories
PostgreSQL (system of record) + Redis (planned active-routine cache)
```

### Backend architecture (Clean Architecture)

The backend follows the Clean Architecture baseline documented in `docs/architecture/overview.md` and `docs/architecture/decisions/ADR-001-clean-architecture.md`.

1. **Domain** (`backend/app/domain/`)
   - Entities, value objects, domain exceptions, repository contracts, states, and strategies.
   - Contains business rules and does not depend on FastAPI, psycopg, or React.
2. **Application** (`backend/app/application/`)
   - Use cases, DTOs, ports, and application services.
   - Coordinates domain behavior through repository/service contracts.
3. **Adapters** (`backend/app/adapters/`)
   - FastAPI routers, dependency wiring, request/response mapping, and API error translation.
   - Converts HTTP input/output to application calls.
4. **Infrastructure** (`backend/app/infrastructure/`)
   - PostgreSQL connection pool, transaction manager, SQL repositories/query adapters, and concrete technical integrations.

Dependencies point inward. Concrete implementations are wired at the composition boundary (`app.main` / adapter dependencies).

### Persistence architecture

- **PostgreSQL** is the authoritative data store.
- Relational tables store structured entities and relationships.
- `routine_structure` stores variable routine block hierarchies as JSONB, persisted with the routine.
- SQL is parameterized and executed directly with `psycopg`; the project does not use an ORM or migration framework.
- Schema changes are managed through versioned SQL scripts.
- **Redis** is provisioned in Docker Compose as a non-authoritative cache for active-routine reads, according to the database design decision.

### Frontend architecture

The frontend is a React + TypeScript SPA organized by application composition, features, and shared modules:

- `src/app/`: app shell, router, layouts, route guards, and navigation.
- `src/features/`: feature-oriented UI and API integration (auth, exercises, routines, reports, etc.).
- `src/shared/`: reusable API client, auth helpers, UI components, hooks, i18n, styles, types, and utilities.
- `src/test/`: automated frontend tests.

The frontend communicates with the backend only through HTTP API contracts.

---

## 🏗️ Architecture & Technologies

| Layer | Technology |
|---|---|
| Frontend | **React 19** + **TypeScript 6** + **Vite 8** |
| Frontend state/data | **TanStack Query 5** + React context/hooks |
| Frontend UI | Custom shared components, CSS modules/global styles, Lucide icons, Recharts, jsPDF |
| Backend | **FastAPI** + **Pydantic** + **Uvicorn** |
| Backend architecture | Clean Architecture (Domain / Application / Adapters / Infrastructure) |
| Database | **PostgreSQL 17** (relational core + `routine_structure` JSONB) |
| Cache | **Redis 8** (provisioned; active-routine cache design) |
| DB access | **psycopg** (direct SQL, parameterized queries, transaction manager) |
| Auth | JWT (`python-jose`) + password hashing (`passlib[bcrypt]`) |
| Containerization | Docker + Docker Compose |
| Frontend testing | **Vitest 5** + Testing Library |
| Backend testing | `unittest` / `pytest` test suites (unit + integration) |
| Version control | Git + GitHub |

---

## 📋 Requirements

- **Node.js 22+** and npm.
- **Python 3.11+** (recommended for the backend virtual environment).
- Docker Engine 24+ and Docker Compose v2.
- Git.
- PostgreSQL 17 (provided as a container; a local `psql` client is optional).

---

## 🚀 Installation and Execution

### 1. Clone the repository

```bash
git clone https://github.com/el-M0ya/Base_de_Batos
cd Base_de_Batos
```

### 2. Start infrastructure services

```bash
cp .env.example .env
docker compose up -d --wait
```

This starts PostgreSQL and Redis. PostgreSQL is available on `localhost:5432` by default.

### 3. Run the backend

```bash
cd backend
python -m venv .venv
```

Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
$env:PYTHONPATH='.'
python -m uvicorn app.main:app --reload
```

The API will be available at `http://localhost:8000`, with docs at `http://localhost:8000/docs`.

### 4. Run the frontend

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

The frontend will be available at `http://localhost:5173`.

For mock/demo mode without a real backend:

```bash
cd frontend
npm install
npm run dev -- --mode mock
```

### 5. Containerized frontend build (optional)

```bash
docker compose --profile full up --build
```

---

## 🧪 Testing

### Frontend

```bash
cd frontend
npm run test
npm run typecheck
npm run lint
```

### Backend

From the repository root, using the project Python environment:

```powershell
$env:PYTHONPATH='backend;.'
python -m unittest discover -s backend/tests/unit -p 'test_*.py' -v
```

Integration tests require a reachable PostgreSQL test database configured by the integration support helpers:

```powershell
$env:PYTHONPATH='backend;.'
python -m unittest discover -s backend/tests/integration -p 'test_*.py' -v
```

---

## 📁 Repository Structure

```text
.
├── backend/                    # FastAPI backend (Clean Architecture)
│   ├── app/
│   │   ├── adapters/           # FastAPI routers, dependencies, API presentation
│   │   ├── application/        # Use cases, DTOs, ports, application services
│   │   ├── core/               # Configuration
│   │   ├── domain/             # Entities, value objects, rules, contracts
│   │   ├── infrastructure/     # PostgreSQL pool, transactions, SQL repositories
│   │   └── main.py             # FastAPI app composition
│   ├── database/
│   │   └── scripts/            # Versioned SQL scripts (schema, constraints, seeds)
│   ├── tests/                  # Unit and integration tests
│   └── requirements.txt
├── frontend/                   # React + TypeScript + Vite SPA
│   ├── src/
│   │   ├── app/                # App shell, router, layouts, guards
│   │   ├── features/           # Feature-oriented UI modules
│   │   ├── shared/             # API client, auth, UI, hooks, i18n, utils
│   │   └── test/               # Frontend tests
│   └── package.json
├── docs/                       # Project documentation
│   ├── architecture/           # Architecture overview and ADRs
│   ├── database/               # Schema, mapping, dictionary, local environment
│   ├── requirements/           # Functional/informational requirements
│   └── project/                # Workflow and project management docs
├── .env.example                # Environment variable template
├── compose.yaml                # Docker Compose services
└── README.md
```

---

## 📖 Documentation

- [Architecture overview](docs/architecture/overview.md)
- [ADR-001: Clean Architecture](docs/architecture/decisions/ADR-001-clean-architecture.md)
- [ADR-002: PostgreSQL + JSONB + direct SQL](docs/architecture/decisions/ADR-002-postgresql-jsonb-direct-sql.md)
- [Database schema](docs/database/schema.md)
- [Database local environment](docs/database/local-environment.md)
- [Database requirements traceability](docs/database/requirements-traceability.md)

---

## 📚 Bibliography

- García Hernández, L.; Montes de Oca Richardson, M. *Sistemas de Bases de Datos: Modelación y Diseño*. Editorial Félix Varela. Cuba, 2005.
- Date, C. J. *An Introduction to Database Systems*. 7th Edition. Addison-Wesley. USA, 2000.
- Hansen, G. W.; Hansen, J. V. *Database Management and Design*. 2nd Edition. Prentice Hall. UK, 1998.
- Course lectures and supplementary reference material.

---

## 📄 License

This project is licensed under the **MIT License**. See the [LICENSE](LICENSE) file for details.

```text
MIT License

Copyright (c) 2025 CETED — Universidad de La Habana

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files...
```

---

## 📬 Contact

If you have questions, feedback, or suggestions, feel free to reach out to any team member via Telegram or GitHub.
