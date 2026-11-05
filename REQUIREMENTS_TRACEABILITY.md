# Requirements Traceability Matrix (RTM)

## Project: Centralized Hostel / Dormitory Management System
**SRS Version:** 1.1 (Academic Evaluation)  
**Date of Verification:** 05 November 2026  
**Status:** 20 / 20 Functional Requirements Implemented and Verified  

---

### Traceability Table (FR-01 to FR-20)

| FR ID | Requirement Name | Description (SRS §3) | Implemented Module | UI Page / API Endpoint | Automated Test Cases | Manual / Black-Box Tests | Verification Status |
|---|---|---|---|---|---|---|---|
| **FR-01** | User Authentication | System authenticates users before granting access; prevents unauthorized entry; generic credential errors. | Module 1 (Auth & Session) | `/login`<br>`/api/auth/login`<br>`/api/auth/me` | `WB-LG-01` to `WB-LG-06` | `TC-01`, `TC-02`, `NEG-01` | **PASS** |
| **FR-02** | Role Management | Enforces role-based permissions for Student/Resident, Warden/Staff, and Administrator across frontend and backend. | Module 1 & 15 (RBAC) | All dashboard routes<br>`/api/users` | `WB-LG-06`, `WB-AL-01`, `WB-CO-01`, `WB-LR-01`, `WB-RQ-03`, `WB-SR-04`, `WB-NF-05` | `TC-03`, `NEG-02`, `NEG-06`, `DT-04` | **PASS** |
| **FR-03** | Resident Registration | Authorized staff registers student records with unique ID and mandatory field validation. | Module 2 (Resident Mgmt) | `/dashboard/residents`<br>`/api/residents` | `WB-RR-01`, `WB-RR-02`, `WB-RR-03` | `TC-04`, `NEG-07` | **PASS** |
| **FR-04** | Hostel Structure | Hierarchical maintenance: Hostel &rarr; Block &rarr; Floor &rarr; Room &rarr; Bed with duplicate detection. | Module 3 (Structure) | `/dashboard/structure`<br>`/api/structure` | `WB-HS-01`, `WB-HS-02`, `WB-HS-03` | `TC-05` | **PASS** |
| **FR-05** | Availability | Real-time visual availability matrix with color indicators: Green (Available), Amber (Allocated), Blue (Checked In), Red (Unavailable). | Module 4 (Availability) | `/dashboard/availability`<br>`/api/availability` | `WB-AV-01`, `WB-AV-02` | `TC-06` | **PASS** |
| **FR-06** | Bed Allocation | Guided workflow allocating free beds to eligible residents. | Module 5 (Allocation) | `/dashboard/allocations`<br>`/api/allocations` | `WB-AL-01` to `WB-AL-06`, `WB-DF-01` | `TC-07`, `DT-01`, `DT-03` | **PASS** |
| **FR-07** | Allocation Validation | Enforces database-level constraint and concurrency lock preventing two active allocations on the same bed. | Module 5 (Allocation Engine) | `prisma/schema.prisma`<br>`/api/allocations` | `WB-AL-05`, `WB-NF-02`, `WB-DF-01` | `TC-08`, `NEG-03`, `DT-02` | **PASS** |
| **FR-08** | Check-In | Records verified resident arrival with timestamp; updates status to CHECKED IN. | Module 6 (Check-In/Out) | `/dashboard/allocations`<br>`/api/allocations/[id]/check-in` | `WB-CI-01`, `WB-CI-02`, `WB-CI-03` | `TC-09`, `TC-10`, `NEG-05` | **PASS** |
| **FR-09** | Check-Out | Records departure timestamp, closes allocation, and instantly returns the bed to AVAILABLE status. | Module 6 (Check-In/Out) | `/dashboard/allocations`<br>`/api/allocations/[id]/check-out` | `WB-CO-01` to `WB-CO-04` | `TC-11`, `TC-12` | **PASS** |
| **FR-10** | Fee Records | Tracks student fee charges, payments received, and outstanding balance (`Balance = Due - Paid`). | Module 7 (Fee Management) | `/dashboard/fees`<br>`/api/fees`<br>`/api/fees/payment` | `WB-FE-01`, `WB-FE-02`, `WB-FE-03` | `TC-18` | **PASS** |
| **FR-11** | Leave Requests | Residents submit leave applications with dates and reason (saved as PENDING); Wardens review and approve/reject. | Module 8 (Leave Management) | `/dashboard/leave`<br>`/api/leave`<br>`/api/leave/[id]/review` | `WB-LV-01` to `WB-LV-05`, `WB-LR-01` to `WB-LR-04` | `TC-13`, `TC-14` | **PASS** |
| **FR-12** | Complaints | Residents submit grievances; staff inspects, updates status (OPEN, IN_PROGRESS, RESOLVED), and logs resolution notes. | Module 9 (Complaints) | `/dashboard/complaints`<br>`/api/complaints`<br>`/api/complaints/[id]` | `WB-RQ-01`, `WB-RQ-02`, `WB-RQ-03` | `TC-15` | **PASS** |
| **FR-13** | Maintenance | Creation, assignment, priority triage, and resolution tracking for repair work orders (electrical, plumbing, carpentry). | Module 10 (Maintenance) | `/dashboard/maintenance`<br>`/api/maintenance`<br>`/api/maintenance/[id]` | `WB-RQ-04` | `TC-16` | **PASS** |
| **FR-14** | Visitor Records | Security log capturing guest name, resident visited, entry time, departure time, and visit purpose. | Module 11 (Visitors) | `/dashboard/visitors`<br>`/api/visitors`<br>`/api/visitors/[id]/check-out` | `WB-VS-01`, `WB-VS-02`, `WB-VS-03` | `TC-17` | **PASS** |
| **FR-15** | Search | Multi-entity indexing across residents, rooms, beds, and allocations with permission-aware scoping. | Module 12 (Search) | `/dashboard/search`<br>`/api/search` | `WB-SR-01` to `WB-SR-04` | `TC-19` | **PASS** |
| **FR-16** | Reports | Generates 10 administrative statistical reports (occupancy percentage calculation with zero-division guard) and CSV export. | Module 13 (Reporting) | `/dashboard/reports`<br>`/api/reports` | `WB-LP-01` to `WB-LP-07` | `TC-20` | **PASS** |
| **FR-17** | Data Update | Authorized users update profile details and fee information while retaining latest valid data. | Module 2 & 7 (Updates) | `/dashboard/residents/[id]`<br>`/api/residents/[id]` | `WB-UP-01`, `WB-UP-02` | `TC-21`, `TC-18` | **PASS** |
| **FR-18** | Data Validation | Server-side validation rejecting missing mandatory fields, negative fees, inverted dates, and malformed records. | All Services & API Routes | Validation layers across services | `WB-LG-01`, `WB-LG-02`, `WB-LV-01` to `04`, `WB-RR-01`, `WB-FE-01`, `WB-VS-01` | `TC-22`, `NEG-04` | **PASS** |
| **FR-19** | Notifications | In-app alerts delivered on leave decisions, fee assignments, and allocation confirmations. | Module 14 (Notifications) | `/api/notifications`<br>Top nav bell dropdown | `WB-NT-01`, `WB-NT-02`, `WB-LV-05`, `WB-LR-03`, `WB-LR-04` | `TC-23` | **PASS** |
| **FR-20** | Audit Information | Append-only historical log of allocations, check-ins, check-outs, fee updates, and status alterations with user attribution. | Module 15 (Audit Trail) | `/dashboard/audit`<br>`/api/audit` | `WB-NF-03`, `WB-AL-06`, `WB-CO-04` | `TC-24` | **PASS** |

---

### Traceability Summary
* Total Defined Functional Requirements: **20**
* Total Verified Functional Requirements: **20**
* Test Coverage: **100% of Functional Requirements mapped to active unit, integration, and E2E test suites.**
