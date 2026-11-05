# Comprehensive Master Test Plan

## Project: Centralized Hostel / Dormitory Management System
**Document Version:** 1.1  
**Project Standard:** Academic Software Engineering Evaluation  
**Reference Documents:** SRS v1.1, Black-Box Testing Presentation, White-Box Testing HMS Specification  

---

## 1. Introduction and Objectives
The objective of this Test Plan is to outline the testing methodology, verification environment, test design techniques, and execution criteria for the Hostel / Dormitory Management System. Testing ensures that all 20 functional requirements (FR-01 to FR-20) and key quality attributes (data integrity, security, concurrency handling, and responsive UX) function strictly according to specification.

---

## 2. Roles Under Test & Permission Boundaries
Testing verifies three discrete application roles:
1. **Resident / Student (`RESIDENT`):**
   - Access limited strictly to personal accommodation profile, fee records, personal leave submissions, and personal grievance/maintenance tracking.
   - Must never access staff operations (bed allocation, leave review, visitor entry, administrative reports, audit logs).
2. **Warden / Hostel Staff (`WARDEN`):**
   - Authorized to conduct operational functions: resident registration, structure maintenance, visual bed grid inspection, bed allocations, check-in, check-out, fee updates, leave approvals/rejections, complaint handling, visitor logging, and operational reports.
3. **System Administrator (`ADMIN`):**
   - Unrestricted operational access plus administrative account lifecycle governance (create warden accounts, activate/deactivate accounts, audit inspection).

---

## 3. Testing Techniques & Methodologies

### 3.1 Black-Box Testing Techniques (External Specification View)
1. **Equivalence Partitioning (EP):** Partition inputs into valid and invalid equivalence classes (e.g., valid credentials vs. missing/invalid credentials, eligible vs. ineligible residents).
2. **Boundary Value Analysis (BVA):** Focus on boundary conditions (e.g., allocating the last available bed in a room, attempting allocation on occupied beds, checking out and immediately re-allocating).
3. **Decision Table Testing (DT):** Evaluate multi-condition decisions (e.g., 3-condition rule matrix for bed allocation: Staff authorized? Resident eligible? Bed unoccupied?).
4. **State Transition Testing:** Follow state lifecycles for:
   - **Bed Lifecycle:** `AVAILABLE` &rarr; `ALLOCATED` &rarr; `CHECKED_IN` &rarr; `AVAILABLE` (post check-out).
   - **Leave Request Lifecycle:** `SUBMITTED` (Pending) &rarr; `APPROVED` / `REJECTED`.
5. **Negative Testing:** Intentionally trigger forbidden or illegal workflows (unauthenticated dashboard access, resident attempting bed allocation, duplicate resident ID registration).

### 3.2 White-Box Testing Techniques (Code-Level Verification)
1. **Basis Path Testing:** Cyclomatic complexity $V(G) = P + 1$ calculated on control flow graphs for `login()`, `allocateBed()`, `checkOut()`, and `submitLeave()`, executing every independent basis path.
2. **Statement & Branch Coverage:** Verify that every statement and branch decision (true/false paths) executes.
3. **Condition Coverage & MC/DC:** Ensure compound boolean conditions (e.g., `if (a == null || a.status !== 'ACTIVE')`) are verified independently.
4. **Loop Testing:** Systematic loop testing on `generateOccupancyReport()` nested loops (skip loop, 1 pass, 2 passes, typical $m$, boundary $n$, and over boundary $n+1$).
5. **Data-Flow Testing:** Trace def-use pairs for state variables (resident, bed, allocation entities) from assignment through decision points and database commits.
6. **Non-Functional Code Inspections:** Salted password hashing verification, database-level unique constraint concurrency checks, append-only audit trail logging.

---

## 4. Testing Stages: Alpha and Beta

### 4.1 Alpha Testing
* **Conducted By:** Internal software engineering development and QA team.
* **Objective:** Systematic verification of all 20 functional requirements, code-level branch coverage, edge cases, double-allocation concurrency prevention, and security guards.
* **Location / Setup:** Controlled local test harness using isolated SQLite test database and Vitest runner.

### 4.2 Beta Testing
* **Conducted By:** Representative student residents and campus hostel wardens.
* **Objective:** Usability, workflow smoothness, mobile layout responsiveness, navigation clarity, and real-world task verification (submitting leave, viewing fee balance, checking in visitors).
* **Location / Setup:** Deployed test instance with pre-populated realistic academic demo data.

---

## 5. Entry and Exit Criteria

### 5.1 Entry Criteria
1. Complete Next.js application codebase compiled and built with zero TypeScript errors.
2. Relational SQLite database schema synchronized via Prisma ORM.
3. Database seeded with realistic demonstration dataset (Admin, Wardens, 10+ Residents, 2 Blocks, Floors, Rooms, and Beds).
4. Automated test runner (`vitest`) configured with code coverage engine (`v8`).

### 5.2 Exit Criteria
1. All automated test cases pass without failures (111 / 111 tests passing).
2. All 20 Functional Requirements (FR-01 to FR-20) mapped to verified tests with status **PASS**.
3. Zero critical or high-severity security/concurrency defects (e.g. no two active allocations allowed for a bed under race conditions).
4. Code coverage verified by actual coverage tool report.
5. All documentation artifacts (`REQUIREMENTS_TRACEABILITY.md`, `TEST_PLAN.md`, `BLACK_BOX_TEST_CASES.md`, `WHITE_BOX_TEST_CASES.md`, `TESTING.md`, `DATABASE_DESIGN.md`) complete and verified.

---

## 6. Test Environment Configuration
* **Runtime:** Node.js v24.21.0
* **Framework:** Next.js 14.2 (App Router) with React 18
* **Language:** TypeScript 5.6
* **Database:** SQLite with Prisma ORM 5.22
* **Testing Engine:** Vitest 2.1.9 with V8 coverage provider
* **Session Security:** HTTP-only cookies with JWT and bcrypt password hashing
