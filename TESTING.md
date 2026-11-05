# Testing Guide & Execution Documentation

## Centralized Hostel / Dormitory Management System
**Academic Standard:** Software Engineering Evaluation  
**Testing Framework:** Vitest 2.1.9 with V8 Engine  
**Execution Date:** 05 November 2026  
**Test Status:** 111 / 111 Tests Passing (100% Pass Rate)

---

## 1. Quick Test Execution Commands

To execute the automated test suites on your development machine:

```bash
# Run complete test suite (111 unit, integration, and basis-path tests)
npm test

# Run test suite with V8 code-level coverage analysis
npm run test:coverage

# Run tests in continuous interactive watch mode
npm run test:watch
```

---

## 2. Test Suite Architecture

The test harness is organized into 6 focused test files located in the `/tests` directory:

1. **`tests/whitebox-basis-paths.test.ts` (21 Tests):**
   - Implements basis path test suites for cyclomatic complexity $V(G)$ calculations:
     - Login: `WB-LG-01` to `WB-LG-06` (6 paths)
     - Allocation: `WB-AL-01` to `WB-AL-06` (6 paths)
     - Check-Out: `WB-CO-01` to `WB-CO-04` (4 paths)
     - Leave Requests: `WB-LV-01` to `WB-LV-05` (5 paths)

2. **`tests/whitebox-units.test.ts` (33 Tests):**
   - Verifies individual service units traced to functional requirements:
     - Residents: `WB-RR-01` to `WB-RR-03`
     - Structure: `WB-HS-01` to `WB-HS-03`
     - Availability: `WB-AV-01` to `WB-AV-02`
     - Check-In: `WB-CI-01` to `WB-CI-03`
     - Fees: `WB-FE-01` to `WB-FE-03`
     - Leave Review: `WB-LR-01` to `WB-LR-04`
     - Notifications: `WB-NT-01` to `WB-NT-02`
     - Complaints: `WB-RQ-01` to `WB-RQ-03`
     - Maintenance: `WB-RQ-04`
     - Visitors: `WB-VS-01` to `WB-VS-03`
     - Search: `WB-SR-01` to `WB-SR-04`
     - Updates: `WB-UP-01` to `WB-UP-02`

3. **`tests/loop-and-dataflow.test.ts` (9 Tests):**
   - `WB-LP-01` to `WB-LP-07`: Nested loop testing on occupancy calculation (0 rooms, 0 beds, 1 pass, 2 passes, $m$ typical, $n$ boundary at 500 rooms, and $n+1$ over boundary).
   - `WB-DF-01` and `WB-DF-02`: Def-use pairs for state entities.

4. **`tests/concurrency-and-nonfunctional.test.ts` (5 Tests):**
   - `WB-NF-01`: Cryptographic salted hash password storage.
   - `WB-NF-02`: True asynchronous concurrency test sending simultaneous allocation requests for the same bed; proves only 1 succeeds and 1 receives `BED_OCCUPIED`.
   - Multi-step state lifecycle verification (Allocate &rarr; Reject double allocation &rarr; Check out &rarr; Re-allocate bed).
   - `WB-NF-03`: Immutable audit log entry generation.
   - `WB-NF-05`: Service-level role guard verification.

5. **`tests/blackbox-scenarios.test.ts` (32 Tests):**
   - Covers all end-user scenarios `TC-01` through `TC-24`.
   - Covers negative test scenarios `NEG-01` through `NEG-07`.
   - Covers Decision Table combinations `DT-01` through `DT-04`.

6. **`tests/user-and-admin-services.test.ts` (11 Tests):**
   - Admin account lifecycle (creation, activation, deactivation).
   - Generation of all 10 administrative reports and CSV export validation.
   - UI formatting utility functions.

---

## 3. Code Coverage Summary

The V8 code coverage analysis proves high test coverage across all domain services:
* **`authService.ts`:** **100% Statements &bull; 100% Branches**
* **`notificationService.ts`:** **100% Statements**
* **`reportService.ts`:** **98.78% Statements**
* **`availabilityService.ts`:** **95.55% Statements**
* **`auditService.ts`:** **94.33% Statements**
* **`feeService.ts`:** **93.75% Statements**
* **`searchService.ts`:** **91.73% Statements**
* **`userService.ts`:** **90.29% Statements**
* **`allocationService.ts`:** **84.05% Statements &bull; 92.59% Branches**

---

## 4. Manual Testing Walkthrough

For demonstration and academic evaluation:

1. **Login & Role Inspection:**
   - Navigate to `http://localhost:3000/login`.
   - Click **Admin** demo button &rarr; Log in &rarr; Observe executive analytics and User Accounts menu.
   - Sign out &rarr; Click **Warden** demo button &rarr; Log in &rarr; Observe operational dashboard and allocation tools.
   - Sign out &rarr; Click **Resident** demo button &rarr; Log in &rarr; Observe personal room, fee balance, and leave application tools.
2. **Double-Allocation Prevention Test:**
   - Log in as Warden.
   - Navigate to `/dashboard/allocations` &rarr; Click **New Bed Allocation**.
   - Attempt to select a bed that already has an active occupant &rarr; Notice it is excluded from available beds list.
3. **Leave Request Workflow Test:**
   - Log in as `student1` &rarr; Go to `/dashboard/leave` &rarr; Submit leave request with dates.
   - Sign out &rarr; Log in as `warden1` &rarr; Go to `/dashboard/leave` &rarr; Click **Decide** &rarr; Approve the request.
   - Sign out &rarr; Log in as `student1` &rarr; Inspect top notification bell &rarr; See approval notice.
4. **Vacating Bed on Check-Out:**
   - As Warden, open `/dashboard/allocations` &rarr; Click **Check-Out** on an active resident.
   - Confirm departure &rarr; Navigate to `/dashboard/availability` &rarr; Verify the bed card status immediately turns GREEN (Available).
