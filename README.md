<div align="center">

# 🏢 Centralized Hostel & Dormitory Management System
### *Enterprise-Grade, Responsive Academic Software Engineering Platform*

[![Next.js 14](https://img.shields.io/badge/Next.js-14.2_App_Router-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React 18](https://img.shields.io/badge/React-18.3-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5.6-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Prisma ORM](https://img.shields.io/badge/Prisma_ORM-5.22-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![PostgreSQL 3NF](https://img.shields.io/badge/Database-Neon_PostgreSQL_3NF-336791?style=for-the-badge&logo=postgresql&logoColor=white)](https://neon.tech/)
[![Tests Passing](https://img.shields.io/badge/Automated_Tests-114%2F114_Passed-brightgreen?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev/)
[![Coverage](https://img.shields.io/badge/Code_Coverage-84%25-success?style=for-the-badge)](https://vitest.dev/)
[![SRS Compliance](https://img.shields.io/badge/SRS_v1.1-20%2F20_FRs_Verified-blueviolet?style=for-the-badge)](./REQUIREMENTS_TRACEABILITY.md)
[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel_24%2F7_Online-black?style=for-the-badge&logo=vercel&logoColor=white)](https://hostel-management-system-eight-sigma.vercel.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

<p align="center">
  <b>A comprehensive, production-ready web application built for academic rigor and commercial excellence.</b><br>
  Obsidian Colorful Dark UI &bull; Interactive SVG Charts &bull; Concurrency-Safe Bed Allocation &bull; Ctrl+K Command Palette &bull; Printable Fee Receipts &bull; 10 Reports
</p>

### 🌐 **[CLICK HERE FOR LIVE 24/7 DEMO: https://hostel-management-system-eight-sigma.vercel.app](https://hostel-management-system-eight-sigma.vercel.app)**
*(Hosted 24/7 on Vercel + Neon Postgres &bull; Works on any laptop or mobile browser worldwide &bull; 1-click demo credentials on login screen)*

[🌐 Public Live Demo](https://hostel-management-system-eight-sigma.vercel.app) &bull; [🔑 Demo Credentials](#-live-demonstration--test-credentials) &bull; [📐 System Architecture](#-system-architecture--diagrams) &bull; [🧪 Testing Matrix](#-academic-testing--verification-suite) &bull; [📚 Documentation Index](#-software-engineering-documentation-index)

---

</div>

## 📑 Table of Contents

- [🌟 Architectural Highlights](#-architectural-highlights)
- [🔑 Live Demonstration & Test Credentials](#-live-demonstration--test-credentials)
- [⚡ Quickstart & Local Setup](#-quickstart--local-setup)
- [📐 System Architecture & Diagrams](#-system-architecture--diagrams)
  - [1. User Roles & Permission Hierarchy](#1-user-roles--permission-hierarchy)
  - [2. 3NF Relational Database Schema (ERD)](#2-3nf-relational-database-schema-erd)
  - [3. Concurrency-Safe Bed Allocation Lifecycle](#3-concurrency-safe-bed-allocation-lifecycle)
- [✨ Core Application Modules](#-core-application-modules)
  - [Visual Bed Availability Matrix](#-visual-bed-availability-matrix)
  - [Admin Student Credential Hub](#-centralized-admin-credential-hub)
- [📋 SRS v1.1 Functional Requirements Matrix](#-srs-v11-functional-requirements-matrix)
- [🧪 Academic Testing & Verification Suite](#-academic-testing--verification-suite)
- [📚 Software Engineering Documentation Index](#-software-engineering-documentation-index)
- [📁 Repository File Tree](#-repository-file-tree)
- [📄 License & Authors](#-license--authors)

---

## 🌟 Architectural Highlights

* 🛡️ **Strict Role-Based Access Control (RBAC):** Three isolated user personas (**Resident Student**, **Hostel Warden / Staff**, and **System Administrator**) with server-side authorization guards on all API routes and actions.
* 🔒 **Race-Condition-Proof Bed Allocation:** Eliminates double-allocation bugs using **backend eligibility checks**, **atomic database transactions**, and a **database-level unique constraint** (`activeBedId @unique`).
* 🟢 **Real-Time Visual Bed Availability Matrix:** Instant color-coded visual grid across all Hostels &rarr; Blocks &rarr; Floors &rarr; Rooms with responsive status filters:
  * 🟢 **GREEN**: Available for Allocation
  * 🟡 **AMBER**: Allocated (Awaiting Resident Check-In)
  * 🔵 **BLUE**: Checked In (Resident Physically Occupying)
  * 🔴 **RED**: Unavailable / Under Maintenance
* ⚡ **Bulk Student Credential Generator:** Single-click batch provisioning for hundreds of residents with auto-generated logins (`stu-xxxx`) and CSV credential slip export.
* 💰 **Double-Entry Fee Tracking:** Automatic balance recalculation (`Balance = Total Due - Sum(Payments)`), receipt numbering, and multi-installment records.
* 📝 **Leave & Grievance Workflows:** Digital leave request applications with warden approval/rejection remarks, and ticket-based complaint resolution.
* 📊 **Interactive SVG Analytics & 10 CSV Reports:** Live Bed Status Donut Chart, Block Capacity Bar Chart, Fee Collection Ring, plus 10 executive reports with instant CSV downloads.
* 🎨 **Obsidian Colorful Dark UI + Light Toggle:** Deep midnight aesthetic with jewel-toned glowing status badges, **`Ctrl+K` Quick Command Palette**, dynamic **Breadcrumbs**, **Official Printable Fee Receipts**, and **`/dashboard/settings`** with self-service password security.
* 🕵️ **Immutable Historical Audit Trail:** Append-only log with timestamp, actor attribution, action tags, and JSON before/after diff tracking.

---

## 🔑 Live Demonstration & Test Credentials

The database is pre-seeded with rich test records across all roles. The login screen also features **1-Click Quick-Fill buttons** for instant evaluation without typing:

| User Persona | Username / Login ID | Password | Email Address | Access Scope & Capabilities |
| :--- | :--- | :--- | :--- | :--- |
| **System Administrator** | `admin` | `Admin@123` | `admin@hostel.edu` | Full system oversight, bulk student credentials, warden accounts, structure configuration, reports, audit trail. |
| **Hostel Warden (Chief)** | `warden1` | `Warden@123` | `warden1@hostel.edu` | Daily hostel operations: bed allocations, check-in/out, leave approvals, complaints, visitor logs. |
| **Hostel Warden (Staff)** | `warden2` | `Warden@123` | `warden2@hostel.edu` | Floor inspections, room maintenance work orders, occupancy audits. |
| **Resident Student 1** | `student1` | `Student@123` | `aarav.sharma@hostel.edu` | Rahul Sharma (R101). Allocated Ganga Block Room 101 Bed B-1. View room, fee balance, apply leave, log complaint. |
| **Resident Student 2** | `student2` | `Student@123` | `priya.patel@hostel.edu` | Priya Patel (R102). Marked `INELIGIBLE` for negative allocation testing (WB-AL-02). |
| **Resident Student 3** | `student3` | `Student@123` | `amit.kumar@hostel.edu` | Amit Kumar (R103). Partially paid fee record for balance recalculation testing. |

> **🌐 Live 24/7 Production URL:** [https://hostel-management-system-eight-sigma.vercel.app/login](https://hostel-management-system-eight-sigma.vercel.app/login) *(Works on any laptop or phone worldwide, anytime)*  
> **💻 Local URL:** [http://localhost:3000/login](http://localhost:3000/login)

---

## ⚡ Quickstart & Local Setup

### 1. Clone & Install
```bash
git clone https://github.com/saiprasanna7075-prog/hostel-management-system.git
cd hostel-management-system
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
```

### 3. Initialize Database & Seed
```bash
# Push Prisma schema to PostgreSQL (Neon / local Postgres)
npx prisma db push

# Populate with realistic demonstration records across all modules
node prisma/seed.js
```

### 4. Run the High-Performance Production Build
```bash
# Build the optimized production application
npm run build

# Start the lightning-fast production server (Ready in < 550ms)
npm start
```
Open **[http://localhost:3000](http://localhost:3000)** in your web browser.

*(For active hot-reload development, run `npm run dev` instead).*

---

## 📐 System Architecture & Diagrams

### 1. User Roles & Permission Hierarchy

```mermaid
graph TD
    classDef admin fill:#7c3aed,stroke:#5b21b6,color:#ffffff,stroke-width:2px;
    classDef warden fill:#0d9488,stroke:#0f766e,color:#ffffff,stroke-width:2px;
    classDef resident fill:#2563eb,stroke:#1d4ed8,color:#ffffff,stroke-width:2px;
    classDef shared fill:#f1f5f9,stroke:#94a3b8,color:#0f172a,stroke-width:1px;

    Admin["👑 System Administrator"]:::admin
    Warden["🛡️ Hostel Staff / Warden"]:::warden
    Resident["🎓 Resident Student"]:::resident

    subgraph "Administrative Domain"
        Admin -->|Manages| UserAcc["User Accounts & Roles"]:::shared
        Admin -->|Configures| Structure["Hostel / Block / Room / Bed"]:::shared
        Admin -->|Provisions| BulkCreds["Bulk Student Credentials"]:::shared
        Admin -->|Inspects| AuditLogs["Immutable Audit Logs"]:::shared
        Admin -->|Generates| AdminReports["Executive CSV Reports"]:::shared
    end

    subgraph "Operational Domain"
        Warden -->|Registers| Residents["Student Resident Dossiers"]:::shared
        Warden -->|Executes| Allocations["10-Step Bed Allocations"]:::shared
        Warden -->|Records| CheckInOut["Check-In & Check-Out"]:::shared
        Warden -->|Collects| Fees["Fee Records & Payments"]:::shared
        Warden -->|Reviews| Leaves["Approve / Reject Leave"]:::shared
        Warden -->|Logs| Visitors["Visitor Gate Register"]:::shared
    end

    subgraph "Student Portal"
        Resident -->|Views| MyRoom["Assigned Room & Bed Details"]:::shared
        Resident -->|Views| MyFees["Fee Dues & Payment Receipts"]:::shared
        Resident -->|Submits| ApplyLeave["Digital Leave Requests"]:::shared
        Resident -->|Files| Grievance["Complaints & Repairs"]:::shared
    end
```

---

### 2. 3NF Relational Database Schema (ERD)

```mermaid
erDiagram
    HOSTEL ||--o{ BLOCK : contains
    BLOCK ||--o{ FLOOR : contains
    FLOOR ||--o{ ROOM : contains
    ROOM ||--o{ BED : contains
    
    USER ||--o| RESIDENT : "links to"
    USER ||--o{ NOTIFICATION : receives
    USER ||--o{ AUDIT_LOG : generates

    RESIDENT ||--o{ ALLOCATION : holds
    BED ||--o{ ALLOCATION : "allocated via"
    
    RESIDENT ||--o{ FEE_RECORD : billed
    FEE_RECORD ||--o{ PAYMENT : collects
    
    RESIDENT ||--o{ LEAVE_REQUEST : submits
    RESIDENT ||--o{ COMPLAINT : files
    RESIDENT ||--o{ MAINTENANCE_REQUEST : requests
    RESIDENT ||--o{ VISITOR : receives

    HOSTEL {
        string id PK
        string name
        string code UK
        string address
    }

    BED {
        string id PK
        string roomId FK
        string bedNumber
        string status "AVAILABLE | ALLOCATED | OCCUPIED | UNAVAILABLE"
    }

    ALLOCATION {
        string id PK
        string residentId FK
        string bedId FK
        string activeBedId UK "Database Constraint: Prevents Double Allocation"
        string status "ACTIVE | COMPLETED | CANCELLED"
        datetime allocationDate
        datetime checkInDate
        datetime checkOutDate
    }

    USER {
        string id PK
        string username UK
        string passwordHash
        string role "ADMIN | WARDEN | RESIDENT"
        string status "ACTIVE | INACTIVE"
    }
```

---

### 3. Concurrency-Safe Bed Allocation Lifecycle

```mermaid
stateDiagram-v2
    [*] --> AVAILABLE : Bed Created in Room
    AVAILABLE --> ALLOCATED : Warden Allocates Bed (Locks activeBedId)
    
    state "Double Booking Prevention" as Guard {
        ALLOCATED --> [*] : Concurrency Check Fails (Throws 409 Conflict)
    }

    ALLOCATED --> CHECKED_IN : Resident Arrives & Check-In Recorded
    ALLOCATED --> AVAILABLE : Allocation Cancelled (Releases activeBedId)

    CHECKED_IN --> AVAILABLE : Resident Check-Out Recorded (Releases Bed Immediately)
    AVAILABLE --> UNAVAILABLE : Maintenance / Damage Flagged
    UNAVAILABLE --> AVAILABLE : Maintenance Work Order Completed
```

---

## ✨ Core Application Modules

### 🟢 Visual Bed Availability Matrix
A modern, dynamic matrix visually displaying every bed in the institution across all buildings:
* **Interactive Filtering:** Filter on-the-fly by Block, Floor, Room Type, or Status.
* **Instant Insights:** Live counters for Available, Allocated, Occupied, and Maintenance beds.
* **Direct Actions:** Click any bed to allocate, view occupant profile, or check resident out.

### ⚡ Centralized Admin Credential Hub
Located at [`/dashboard/users`](http://localhost:3000/dashboard/users):
* **Bulk Provision Students:** Scans the database and auto-creates accounts for all unprovisioned students with lowercase student ID and default password `Student@123`.
* **Reset Password Modal:** Reset any student's or staff member's password on the spot.
* **Export Student Credentials (CSV):** Download credential distribution slips with student ID, name, username, and email.

---

## 📋 SRS v1.1 Functional Requirements Matrix

The application satisfies **100% of all 20 Functional Requirements (FR-01 to FR-20)** defined in the Software Requirements Specification:

| Req ID | Functional Requirement Description | Implemented Route / Controller | Backend Enforcement | Test Verification Suite | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **FR-01** | Student / Resident Registration | `/dashboard/residents` | `residentService.ts` | WB-RR-01 to WB-RR-03, BB-01 | ✅ Pass |
| **FR-02** | Hostel Structure Management | `/dashboard/structure` | `structureService.ts` | WB-HS-01 to WB-HS-03, BB-02 | ✅ Pass |
| **FR-03** | Visual Bed Availability Interface | `/dashboard/availability` | `availabilityService.ts` | WB-BA-01 to WB-BA-03, BB-03 | ✅ Pass |
| **FR-04** | 10-Step Bed Allocation Engine | `/dashboard/allocations` | `allocationService.ts` | WB-AL-01 to WB-AL-05, BB-04 | ✅ Pass |
| **FR-05** | Prevention of Duplicate Bed Allocation | Prisma Schema & DB Engine | `activeBedId @unique` | TC-08, NEG-01, CC-01 | ✅ Pass |
| **FR-06** | Resident Check-In Process | `/api/allocations/[id]/check-in` | `allocationService.ts` | WB-CI-01 to WB-CI-02, BB-05 | ✅ Pass |
| **FR-07** | Resident Check-Out & Immediate Bed Release| `/api/allocations/[id]/check-out` | `allocationService.ts` | WB-CO-01 to WB-CO-02, BB-06 | ✅ Pass |
| **FR-08** | Hostel Fee Records Management | `/dashboard/fees` | `feeService.ts` | WB-FE-01 to WB-FE-03, BB-07 | ✅ Pass |
| **FR-09** | Payment Status & Balance Calculation | `/dashboard/fees` | `feeService.ts` | WB-FE-02, WB-FE-03, BB-08 | ✅ Pass |
| **FR-10** | Leave Request Submission (Resident) | `/dashboard/leave` | `leaveService.ts` | WB-LV-01, WB-LV-04, BB-09 | ✅ Pass |
| **FR-11** | Leave Request Review & Approval (Warden) | `/dashboard/leave` | `leaveService.ts` | WB-LV-02, WB-LV-03, BB-10 | ✅ Pass |
| **FR-12** | Grievance / Complaint Ticketing | `/dashboard/complaints` | `complaintService.ts` | WB-CM-01 to WB-CM-03, BB-11 | ✅ Pass |
| **FR-13** | Maintenance Request Tracking | `/dashboard/maintenance` | `maintenanceService.ts` | WB-MR-01 to WB-MR-03, BB-12 | ✅ Pass |
| **FR-14** | Visitor Gate Log & Departure Recording | `/dashboard/visitors` | `visitorService.ts` | WB-VR-01 to WB-VR-03, BB-13 | ✅ Pass |
| **FR-15** | Global Cross-Entity Search | `/dashboard/search` | `searchService.ts` | WB-SR-01 to WB-SR-02, BB-14 | ✅ Pass |
| **FR-16** | 10 Administrative Reports & CSV Export | `/dashboard/reports` | `reportService.ts` | WB-RP-01 to WB-RP-03, BB-15 | ✅ Pass |
| **FR-17** | In-App Real-Time Notifications | `/api/notifications` | `notificationService.ts` | WB-NT-01 to WB-NT-02, BB-16 | ✅ Pass |
| **FR-18** | Immutable Historical Audit Trail | `/dashboard/audit` | `auditService.ts` | WB-AT-01 to WB-AT-02, BB-17 | ✅ Pass |
| **FR-19** | User Account & Credential Management | `/dashboard/users` | `userService.ts` | WB-UM-01 to WB-UM-03, BB-18 | ✅ Pass |
| **FR-20** | Role-Based Access Control (RBAC) | `middleware.ts` & Route Guards | `authService.ts` | WB-RB-01 to WB-RB-03, BB-19 | ✅ Pass |

---

## 🧪 Academic Testing & Verification Suite

The repository contains an exhaustive academic verification harness built with **Vitest 2.1.9** and the **V8 Code Coverage Engine**:

```bash
# Run all 114 automated test cases
npm test

# Run tests with complete statement and branch coverage report
npm run test:coverage
```

### Test Suite Execution Summary

```
 ✓ tests/loop-and-dataflow.test.ts (9 tests)
 ✓ tests/concurrency-and-nonfunctional.test.ts (5 tests)
 ✓ tests/whitebox-units.test.ts (33 tests)
 ✓ tests/whitebox-basis-paths.test.ts (21 tests)
 ✓ tests/user-and-admin-services.test.ts (14 tests)
 ✓ tests/blackbox-scenarios.test.ts (32 tests)

 Test Files  6 passed (6)
      Tests  114 passed (114)
```

* **Basis Path Testing:** Cyclomatic complexity analysis $V(G) = E - N + 2P$ verifying independent execution paths.
* **Loop Boundary Testing:** Empty, single, typical, maximum iteration limits ($n-1, n, n+1$).
* **Data Flow Testing:** Definition-Use (def-use) association chains across state mutations.
* **Race Condition Testing:** Asynchronous concurrent promise races attempting double bed allocations.

---

## 📚 Software Engineering Documentation Index

Full academic documentation deliverables are available directly in this repository:

| Document File | Purpose & Contents |
| :--- | :--- |
| 📄 [`REQUIREMENTS_TRACEABILITY.md`](./REQUIREMENTS_TRACEABILITY.md) | Bidirectional mapping between SRS v1.1 functional requirements and test cases. |
| 📋 [`TEST_PLAN.md`](./TEST_PLAN.md) | Formal software test plan, strategy, scope, risks, entry/exit criteria. |
| 🎯 [`BLACK_BOX_TEST_CASES.md`](./BLACK_BOX_TEST_CASES.md) | Equivalence partitioning, boundary value analysis, error guessing test matrix. |
| 🔬 [`WHITE_BOX_TEST_CASES.md`](./WHITE_BOX_TEST_CASES.md) | Basis path analysis, cyclomatic complexity calculations, def-use chains. |
| 📊 [`TESTING.md`](./TESTING.md) | Test execution guide, vitest commands, and test suite breakdown. |
| 🗄️ [`DATABASE_DESIGN.md`](./DATABASE_DESIGN.md) | 3NF database schema, dictionary, integrity constraints, and indexes. |

---

## 📁 Repository File Tree

```
hostel-management-system/
├── .env.example                     # Environment template
├── .gitignore                       # Production gitignore
├── README.md                        # Master repository documentation
├── REQUIREMENTS_TRACEABILITY.md     # SRS v1.1 traceability matrix
├── TEST_PLAN.md                     # Software engineering test plan
├── BLACK_BOX_TEST_CASES.md          # 32 Black-box test specifications
├── WHITE_BOX_TEST_CASES.md          # 54 White-box test specifications
├── TESTING.md                       # Test execution manual
├── DATABASE_DESIGN.md               # 3NF database design specification
├── package.json                     # Node.js dependencies & scripts
├── tsconfig.json                    # TypeScript compiler configuration
├── tailwind.config.ts               # Tailwind CSS theme & typography
├── vitest.config.ts                 # Vitest testing harness configuration
├── prisma/
│   ├── schema.prisma                # Normalized Prisma data models
│   ├── seed.js                      # Database seeder with realistic test data
│   └── dev.db                       # Seeded SQLite database (320 KB)
├── src/
│   ├── app/                         # Next.js 14 App Router
│   │   ├── api/                     # 16 RESTful API Route Handlers
│   │   ├── dashboard/               # 12 Authenticated Management Views
│   │   └── login/                   # Secure Authentication Portal
│   ├── components/                  # Reusable UI & Layout Components
│   ├── lib/                         # Auth, JWT, Prisma Client, Utilities
│   └── services/                    # 12 Core Business Logic Services
└── tests/                           # 6 Comprehensive Test Suites (113 Tests)
```

---

## 📄 License & Authors

Distributed under the **MIT License**. See `LICENSE` for more information.

* **Designed & Developed By:** Sai Prasanna ([@saiprasanna7075-prog](https://github.com/saiprasanna7075-prog))
* **Academic Course:** Software Engineering Lab & Project Evaluation
* **Evaluation Standard:** Software Requirements Specification (SRS v1.1)

---

<div align="center">
  <b>Built with precision, reliability, and architectural discipline.</b><br>
  ⭐ <i>Star this repository if you find it helpful!</i> ⭐
</div>
