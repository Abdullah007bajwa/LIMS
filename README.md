# Neural Nest LIMS (Laboratory Information Management System)

Neural Nest LIMS is a modern, enterprise-ready Laboratory Information Management System built with a FastAPI (Python) backend and a Flutter (Dart) frontend. It is designed to be a lightweight, Windows-native alternative to traditional LIMS solutions (such as SENAITE LIMS) while maintaining a clean architecture and full feature parity for core workflows, sample processing, quality control (QC), and audit trails (21 CFR Part 11).

---

## Repository Architecture

This workspace is managed as a monorepo consisting of the following core directories:

```
e:\LMS/
├── ui/                   # Flutter-based Frontend application (web & desktop client)
├── windows-port/         # FastAPI-based Backend application & database models
├── tests/                # System-wide verification and E2E tests
│   └── e2e/              # Playwright (TypeScript/Node) integration test suite
└── .venv/                # Python virtual environment for backend development
```

### Component Interaction

```mermaid
graph TD
    User([User / Lab Analyst]) <--> |Interacts with UI| Flutter[Flutter Frontend Client<br/><code>/ui</code>]
    Flutter <--> |REST API / JSON| FastAPI[FastAPI Backend Server<br/><code>/windows-port</code>]
    FastAPI <--> |SQLAlchemy 2.0 ORM| DB[(Database<br/>SQLite / PostgreSQL)]
    Playwright[Playwright E2E Tests<br/><code>/tests/e2e</code>] -.-> |Automates & Validates| Flutter
    Playwright -.-> |Verifies API Behavior| FastAPI
```

---

## Features

- **Workflow Lifecycle State Machine:** Full sample lifecycle tracking from registration, reception, verification, to publication (with versioning and copy/split sample support).
- **Quality Control (QC):** Complete implementation of Reference Definitions, Reference Analyses, and automated Westgard rule evaluation.
- **Audit Logging (21 CFR Part 11):** Immutable trail recording user actions, changes, and electronic signatures.
- **Calculation Engine:** Supports automated execution of analytical formulas on results.
- **Dynamic Specifications:** Context-aware verification limits (e.g., age/gender adjusted limits for lab parameters).
- **Barcode & QR Generation:** Automated ID generator supporting standard barcodes (Code 128) and QR codes.

---

## Getting Started

Follow the setup steps below to get the entire LIMS suite up and running locally.

### 1. Backend Setup (`windows-port`)

The backend is built with FastAPI and SQLite/PostgreSQL.

1. **Navigate to the backend directory:**
   ```powershell
   cd e:\LMS\windows-port
   ```

2. **Set up a Python virtual environment:**
   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   ```

3. **Install dependencies:**
   ```powershell
   pip install -r requirements.txt
   ```

4. **Configure environment variables:**
   Copy the template environment file to `.env` and configure your settings:
   ```powershell
   copy .env.template .env
   ```

5. **Initialize the database and seed initial test data:**
   ```powershell
   python -c "from app.db import init_db; init_db()"
   python seed_test_users.py
   python seed_lab_tests.py
   ```

6. **Run the FastAPI server:**
   ```powershell
   python -m app.main
   # Or run via uvicorn directly:
   uvicorn app.main:app --reload
   ```

- **API Documentation:** View Swagger UI at [http://localhost:8000/docs](http://localhost:8000/docs)

### 2. Frontend Setup (`ui`)

The frontend is a cross-platform desktop and web app built with Flutter.

1. **Navigate to the frontend directory:**
   ```powershell
   cd e:\LMS\ui
   ```

2. **Install Flutter packages:**
   ```bash
   flutter pub get
   ```

3. **Verify/Update API base URL:**
   Open `lib/core/api/api_client.dart` and ensure it targets your local backend instance (e.g., `http://localhost:8000/api/v1`).

4. **Run the web/desktop app:**
   ```bash
   flutter run -d chrome --web-port 8082
   ```

### 3. Running End-to-End Tests (`tests/e2e`)

Automated tests are written with Playwright to validate the entire workflow.

1. **Prerequisites:** Ensure the Backend is running on port `8000` and the Frontend is running on port `8082`.

2. **Navigate to the tests folder and install dependencies:**
   ```bash
   cd e:\LMS\tests\e2e
   npm install
   ```

3. **Run the tests:**
   ```bash
   # Run all tests headlessly
   npx playwright test

   # Run tests in Playwright UI Mode (interactive debugging)
   npx playwright test --ui
   ```

---

## Detailed Documentation

Refer to these guides in the root workspace for deep dives into specific areas:
- **Comprehensive Assessment:** [COMPREHENSIVE_TECHNICAL_REPORT.md](file:///e:/LMS/COMPREHENSIVE_TECHNICAL_REPORT.md)
- **Workflow & Calculations:** [WORKFLOW_MECHANISM_EXPLAINED.md](file:///e:/LMS/WORKFLOW_MECHANISM_EXPLAINED.md)
- **LIMS Concepts:** [LIMS_CONCEPTS_EXPLAINED.md](file:///e:/LMS/LIMS_CONCEPTS_EXPLAINED.md)
- **Database Schema & Columns:** [ANALYSES_COLUMNS_EXPLANATION.md](file:///e:/LMS/ANALYSES_COLUMNS_EXPLANATION.md)
