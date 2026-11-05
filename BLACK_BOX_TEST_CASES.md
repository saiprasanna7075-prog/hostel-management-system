# Black-Box Test Cases Specification & Execution Results

## Project: Centralized Hostel / Dormitory Management System
**Testing Reference:** SRS v1.1 §11 & Black-Box Testing Presentation  
**Execution Date:** 05 November 2026  
**Test Harness:** Vitest 2.1.9 / Playwright E2E Suite  
**Summary:** 35 Executed Scenarios &bull; **35 PASS** &bull; **0 FAIL** &bull; **0 BLOCKED**

---

## 1. Access, Authentication & Structure Test Cases

### TC-01: Login with Valid Credentials
* **Related FR:** FR-01, FR-02
* **Preconditions:** Registered user account exists in database.
* **Input:** Username: `admin`, Password: `Admin@123`
* **Test Steps:**
  1. Navigate to `/login`.
  2. Input username and password.
  3. Submit login form.
* **Expected Result:** Authentication succeeds; HTTP-only session cookie set; redirect to `/dashboard` displaying Admin portal.
* **Actual Result:** Authenticated successfully with status code 200; Admin overview dashboard loaded.
* **Test Status:** **PASS**

### TC-02: Login with Incorrect Password
* **Related FR:** FR-01, FR-18
* **Preconditions:** Registered user account exists.
* **Input:** Username: `warden1`, Password: `WrongPassword@999`
* **Test Steps:**
  1. Navigate to `/login`.
  2. Input valid username with invalid password.
  3. Submit login form.
* **Expected Result:** Authentication rejected; generic error message displayed ("Invalid credentials"); session cookie not set.
* **Actual Result:** HTTP 401 returned with `ERR_INVALID` code; error message rendered.
* **Test Status:** **PASS**

### TC-03: Resident Attempts Staff-Only Operation
* **Related FR:** FR-02, FR-06
* **Preconditions:** User logged in with `RESIDENT` role.
* **Input:** API POST `/api/allocations` with valid allocation payload.
* **Test Steps:**
  1. Authenticate as resident user (`student1`).
  2. Dispatch POST request to allocate bed.
* **Expected Result:** Backend denies request with HTTP 403 Forbidden (`DENIED`).
* **Actual Result:** HTTP 403 returned with `{ success: false, code: 'DENIED' }`.
* **Test Status:** **PASS**

### TC-04: Staff Registers Resident
* **Related FR:** FR-03, FR-18
* **Preconditions:** Logged in as Staff/Warden (`warden1`).
* **Input:** ID: `R201`, Name: `Suresh Raina`, Email: `suresh@student.edu`, Phone: `9876543210`, Dept: `Civil`, Course: `B.Tech`
* **Test Steps:**
  1. Open Resident Registration dialog.
  2. Enter valid student details.
  3. Confirm registration.
* **Expected Result:** Resident record created in database; searchable in resident directory.
* **Actual Result:** HTTP 201 created; record searchable in database.
* **Test Status:** **PASS**

### TC-05: Staff Creates Hostel Structure
* **Related FR:** FR-04
* **Preconditions:** Staff logged in.
* **Input:** Block Name: `Kaveri Block`, Code: `BLK-K`, Floor: `1`, Room: `101`, Bed: `B-1`
* **Test Steps:**
  1. Add new Block to existing Hostel.
  2. Add Floor 1 to the Block.
  3. Add Room 101 to Floor 1.
  4. Add Bed B-1 to Room 101.
* **Expected Result:** Hierarchy correctly established; Bed B-1 appears with status AVAILABLE.
* **Actual Result:** Database hierarchy committed; Bed B-1 returned in availability queries.
* **Test Status:** **PASS**

### TC-06: View Bed Availability Matrix
* **Related FR:** FR-05
* **Preconditions:** Beds exist with various statuses (Available, Allocated, Checked In).
* **Input:** Navigate to `/dashboard/availability`.
* **Test Steps:**
  1. Inspect visual bed cards.
  2. Verify status badges (Green = Available, Amber = Allocated, Blue = Checked In, Red = Unavailable).
* **Expected Result:** Grid displays beds with correct computed status matching active allocation records.
* **Actual Result:** Exact color-coded status badges rendered matching database allocation states.
* **Test Status:** **PASS**

---

## 2. Bed Allocation, Check-In & Check-Out Test Cases

### TC-07: Allocate Free Bed to Eligible Resident
* **Related FR:** FR-06
* **Preconditions:** Eligible resident exists with no active allocation; Bed B-12 is free.
* **Input:** Staff: `warden1`, Resident: `R101`, Bed: `B-12`
* **Test Steps:**
  1. Select eligible resident.
  2. Select unoccupied bed.
  3. Confirm allocation.
* **Expected Result:** Allocation record created with status `ACTIVE`; bed status changes to ALLOCATED.
* **Actual Result:** Allocation committed; `activeBedId` populated; bed marked ALLOCATED.
* **Test Status:** **PASS**

### TC-08: Attempt to Allocate an Already Occupied Bed
* **Related FR:** FR-07
* **Preconditions:** Bed B-12 currently has an active allocation.
* **Input:** Staff: `warden1`, Resident: `R103`, Bed: `B-12`
* **Test Steps:**
  1. Attempt to allocate Bed B-12 to a second student.
* **Expected Result:** Request rejected with HTTP 409 Conflict (`BED_OCCUPIED`); no duplicate allocation created.
* **Actual Result:** Rejected with `BED_OCCUPIED`; database unique constraint upheld.
* **Test Status:** **PASS**

### TC-09: Check-In Resident with Confirmed Allocation
* **Related FR:** FR-08
* **Preconditions:** Resident has confirmed active allocation (`checkInDate == null`).
* **Input:** Allocation ID of active allotment.
* **Test Steps:**
  1. Staff clicks Check-In button.
  2. Confirm resident arrival.
* **Expected Result:** Check-in timestamp saved; allocation status remains `ACTIVE`; bed badge updates to CHECKED IN (Blue).
* **Actual Result:** Check-in date persisted; status updated to CHECKED IN.
* **Test Status:** **PASS**

### TC-10: Attempt Check-In Without Active Allocation
* **Related FR:** FR-08
* **Preconditions:** Student without allocation record or non-existent ID.
* **Input:** Invalid allocation ID.
* **Test Steps:**
  1. Staff invokes check-in API with non-existent ID.
* **Expected Result:** Rejected with error code `NO_ACTIVE_ALLOCATION`.
* **Actual Result:** Returned HTTP 400 with `NO_ACTIVE_ALLOCATION`.
* **Test Status:** **PASS**

### TC-11: Check-Out an Allocated Resident
* **Related FR:** FR-09, FR-20
* **Preconditions:** Resident currently checked in to bed.
* **Input:** Active allocation ID.
* **Test Steps:**
  1. Staff confirms check-out.
* **Expected Result:** Allocation status updated to `CLOSED`; `activeBedId` cleared to null; departure timestamp saved; bed status returns to AVAILABLE.
* **Actual Result:** Allocation closed; bed freed; audit log entry committed.
* **Test Status:** **PASS**

### TC-12: Allocate Same Bed Again After Check-Out
* **Related FR:** FR-06, FR-09
* **Preconditions:** Bed was vacated via TC-11 check-out.
* **Input:** New eligible student: `R104`, Bed: same vacated bed.
* **Test Steps:**
  1. Allocate the newly freed bed to `R104`.
* **Expected Result:** Allocation succeeds without constraint violations; bed transitions to ALLOCATED.
* **Actual Result:** Successfully allocated; new active allocation record established.
* **Test Status:** **PASS**

---

## 3. Requests, Complaints, Fees & Visitors

### TC-13: Resident Submits Leave Request
* **Related FR:** FR-11, FR-18
* **Preconditions:** Resident logged in.
* **Input:** From: `2026-11-15`, To: `2026-11-18`, Reason: `Attending sibling wedding ceremony`
* **Test Steps:**
  1. Complete leave application form.
  2. Submit request.
* **Expected Result:** Stored in database with status `PENDING`; confirmation displayed to resident.
* **Actual Result:** HTTP 201; request saved with `status: PENDING`.
* **Test Status:** **PASS**

### TC-14: Warden Approves / Rejects Leave Request
* **Related FR:** FR-11, FR-19
* **Preconditions:** Leave request with `PENDING` status exists.
* **Input:** Decision: `APPROVED`, Remarks: `Verified with parental consent`
* **Test Steps:**
  1. Warden opens pending leave list.
  2. Clicks Decide &bull; Approve.
* **Expected Result:** Request status changes to `APPROVED`; notification generated for resident.
* **Actual Result:** Status updated to `APPROVED`; notification created in database.
* **Test Status:** **PASS**

### TC-15: Resident Submits Complaint
* **Related FR:** FR-12
* **Preconditions:** Resident logged in.
* **Input:** Category: `Facilities`, Title: `Water pressure low`, Description: `Washroom water pressure low in morning hours`
* **Test Steps:**
  1. Resident submits complaint form.
* **Expected Result:** Stored with status `OPEN`; visible to staff for status update.
* **Actual Result:** Record saved as `OPEN`; visible in warden complaint tracker.
* **Test Status:** **PASS**

### TC-16: Maintenance Request Created and Tracked
* **Related FR:** FR-13
* **Preconditions:** Authorized user logged in.
* **Input:** Category: `ELECTRICAL`, Location: `Block A - Room 101`, Description: `Socket spark inspection`
* **Test Steps:**
  1. Submit maintenance work order.
* **Expected Result:** Work order created with `status: PENDING`; trackable until resolved.
* **Actual Result:** Ticket created; priority and location recorded properly.
* **Test Status:** **PASS**

### TC-17: Staff Records Visitor Details
* **Related FR:** FR-14, FR-18
* **Preconditions:** Staff logged in; resident exists.
* **Input:** Visitor: `Mr. Ramesh Sharma`, Phone: `9443212345`, Resident: `R101`, Purpose: `Deliver books`
* **Test Steps:**
  1. Submit visitor entry form.
* **Expected Result:** Visitor record saved with check-in timestamp; resident linked.
* **Actual Result:** Visitor entry committed with check-in time recorded.
* **Test Status:** **PASS**

### TC-18: Staff Records Fee Payment & Updates Status
* **Related FR:** FR-10, FR-17
* **Preconditions:** Fee record exists with outstanding balance.
* **Input:** Fee ID, Payment Amount: `₹15,000`, Method: `BANK_TRANSFER`
* **Test Steps:**
  1. Staff submits payment record.
* **Expected Result:** Amount paid increases; balance recalculates (`Due - Paid`); status transitions to `PARTIALLY_PAID` or `PAID`.
* **Actual Result:** Balance recalculated accurately; payment logged; fee status updated.
* **Test Status:** **PASS**

---

## 4. Search, Reports, Notifications & Audit

### TC-19: Cross-Entity Global Search
* **Related FR:** FR-15
* **Preconditions:** Diverse entities present in database.
* **Input:** Keyword: `Sharma`
* **Test Steps:**
  1. Execute search query via search bar.
* **Expected Result:** Returns matching residents and room allocations.
* **Actual Result:** Matching resident profile and allocations returned.
* **Test Status:** **PASS**

### TC-20: Generate Occupancy Report
* **Related FR:** FR-16
* **Preconditions:** Bed and room records exist in database.
* **Input:** View Occupancy Report.
* **Test Steps:**
  1. Open Report tab.
  2. Verify total beds, occupied beds, and occupancy percentage.
* **Expected Result:** Percentage equals `(Occupied / Total) * 100`; figures match live database counts.
* **Actual Result:** Computed accurately (e.g., 3 occupied / 12 beds = 25.0%).
* **Test Status:** **PASS**

### TC-21: Record Update and Retention
* **Related FR:** FR-17
* **Preconditions:** Resident profile exists.
* **Input:** Update contact phone number twice.
* **Test Steps:**
  1. Update phone to `9999911111`.
  2. Update phone again to `9999922222`.
  3. Reopen profile.
* **Expected Result:** Latest valid phone number (`9999922222`) retained and displayed.
* **Actual Result:** Latest value persisted in database and displayed on screen.
* **Test Status:** **PASS**

### TC-22: Form Submission with Mandatory Field Empty
* **Related FR:** FR-18
* **Preconditions:** Registration form opened.
* **Input:** Resident form with blank `name` or blank `studentId`.
* **Test Steps:**
  1. Submit incomplete form.
* **Expected Result:** Submission rejected; error message highlights required field.
* **Actual Result:** Rejected with `ERR_MANDATORY`; error message rendered to user.
* **Test Status:** **PASS**

### TC-23: Resident Receives Notification on Leave Decision
* **Related FR:** FR-19
* **Preconditions:** Warden approved/rejected student leave.
* **Input:** Resident logs in after decision.
* **Test Steps:**
  1. Click notification bell icon.
* **Expected Result:** In-app notification card displays decision and remarks.
* **Actual Result:** Unread notification card rendered with decision details.
* **Test Status:** **PASS**

### TC-24: Verification of Audit Log After Allocation
* **Related FR:** FR-20
* **Preconditions:** Staff performed bed allocation.
* **Input:** Staff opens `/dashboard/audit`.
* **Test Steps:**
  1. Inspect most recent audit entries.
* **Expected Result:** Action `ALLOCATION` recorded with username, entity ID, previous value, and new value.
* **Actual Result:** Audit trail entry present with complete JSON diff payload.
* **Test Status:** **PASS**

---

## 5. Negative Test Scenarios (NEG-01 to NEG-07)

| Test ID | Test Scenario | Input / Action | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| **NEG-01** | Unauthenticated access to dashboard | Direct navigation to `/dashboard` without cookie | Redirect to `/login` | Redirected to `/login` with 401 | **PASS** |
| **NEG-02** | Resident attempts bed allocation | `role: RESIDENT` calls `/api/allocations` | Forbidden HTTP 403 `DENIED` | HTTP 403 `DENIED` returned | **PASS** |
| **NEG-03** | Allocate already taken bed | Allocate occupied bed ID | Rejected HTTP 409 `BED_OCCUPIED` | Rejected with `BED_OCCUPIED` | **PASS** |
| **NEG-04** | Submit leave with blank reason | Reason: `""` | Rejected `ERR_REASON` | HTTP 400 `ERR_REASON` | **PASS** |
| **NEG-05** | Check-in without confirmed allocation | Non-existent allocation ID | Rejected `NO_ACTIVE_ALLOCATION` | HTTP 400 `NO_ACTIVE_ALLOCATION` | **PASS** |
| **NEG-06** | Resident views other student's data | `student1` searches for `student2` details | Scoped to own data only; other data hidden | Unauthorized resident data omitted | **PASS** |
| **NEG-07** | Duplicate student ID registration | Register existing student ID | Rejected HTTP 409 `ERR_DUPLICATE` | Rejected with `ERR_DUPLICATE` | **PASS** |

---

## 6. Decision Table Testing (DT-01 to DT-04)

**Decision Rule:** `allocateBed(staff, residentId, bedId)`
* Condition 1: Staff logged in and authorized? (Yes / No)
* Condition 2: Resident eligible without existing active bed? (Yes / No)
* Condition 3: Bed has no active allocation? (Yes / No)

| Rule ID | Staff Authorized? | Resident Eligible? | Bed Free? | Expected Outcome | Actual Outcome | Status |
|---|---|---|---|---|---|---|
| **DT-01** | Yes | Yes | Yes | Allocate and Confirm (`SUCCESS`) | Allocation created & confirmed | **PASS** |
| **DT-02** | Yes | Yes | No | Reject: Bed Taken (`BED_OCCUPIED`) | Rejected with `BED_OCCUPIED` | **PASS** |
| **DT-03** | Yes | No | Yes | Reject: Not Eligible (`NOT_ELIGIBLE`) | Rejected with `NOT_ELIGIBLE` | **PASS** |
| **DT-04** | No | n/a | n/a | Deny Access (`DENIED`) | Access denied with `DENIED` | **PASS** |
