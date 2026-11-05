# Database Architecture & Relational Schema Design

## Project: Centralized Hostel / Dormitory Management System
**Database Engine:** SQLite (Local Development) via Prisma ORM v5.22  
**Schema Normalization:** 3NF (Third Normal Form) Relational Model  

---

## 1. Entity-Relationship Overview

The database comprises 15 normalized relational models designed for data consistency, referential integrity, and concurrency safety:

```mermaid
erDiagram
    Hostel ||--o{ Block : contains
    Block ||--o{ Floor : has
    Floor ||--o{ Room : contains
    Room ||--o{ Bed : has
    User ||--o| Resident : links
    Resident ||--o{ Allocation : receives
    Bed ||--o{ Allocation : assigned_to
    Resident ||--o{ FeeRecord : charged
    FeeRecord ||--o{ Payment : receives
    Resident ||--o{ LeaveRequest : submits
    Resident ||--o{ Complaint : lodges
    Resident ||--o{ MaintenanceRequest : reports
    Resident ||--o{ Visitor : receives
    User ||--o{ Notification : receives
    User ||--o{ AuditLog : performs
```

---

## 2. Table Specifications & Model Definitions

### 2.1 `User` (Authentication & RBAC)
* **`id`** (`String`, PK): Unique cuid.
* **`username`** (`String`, Unique): User sign-in handle.
* **`passwordHash`** (`String`): Salted bcrypt cryptographic hash ($2a$10$...).
* **`role`** (`String`): One of `ADMIN`, `WARDEN`, `RESIDENT`.
* **`status`** (`String`): `ACTIVE` or `INACTIVE` (enforces account deactivation).
* **`name`** (`String`): Full name.
* **`email`** (`String`, Unique, Nullable): Contact email address.
* **`residentId`** (`String`, FK, Unique, Nullable): Foreign key linking to `Resident`.

### 2.2 `Resident` (Student Profile)
* **`id`** (`String`, PK): Unique identifier.
* **`studentId`** (`String`, Unique): Student roll/matriculation number (e.g. `R101`).
* **`name`** (`String`): Full student name.
* **`email`** (`String`, Unique): Institutional student email.
* **`phone`** (`String`): Contact phone number.
* **`department`** (`String`): Academic department (e.g. `Computer Science`).
* **`course`** (`String`): Program degree (e.g. `B.Tech CSE`).
* **`gender`** (`String`): `MALE`, `FEMALE`, or `OTHER`.
* **`emergencyContact`** (`String`, Nullable): Parent/guardian phone.
* **`eligibilityStatus`** (`String`): `ELIGIBLE` or `INELIGIBLE`.
* **`status`** (`String`): `ACTIVE` or `INACTIVE`.

### 2.3 `Hostel Structure Entities`
* **`Hostel`:** `id`, `name` (unique), `code` (unique), `description`, `address`.
* **`Block`:** `id`, `hostelId` (FK), `name`, `code`, `gender` (`MALE`, `FEMALE`, `COED`). Composite unique `[hostelId, name]`.
* **`Floor`:** `id`, `blockId` (FK), `floorNumber`, `name`. Composite unique `[blockId, floorNumber]`.
* **`Room`:** `id`, `floorId` (FK), `roomNumber`, `capacity`, `roomType` (`SINGLE`, `DOUBLE`, `TRIPLE`), `status` (`ACTIVE`, `MAINTENANCE`). Composite unique `[floorId, roomNumber]`.
* **`Bed`:** `id`, `roomId` (FK), `bedNumber` (e.g. `B-1`, `B-12`), `configuredStatus` (`AVAILABLE`, `UNAVAILABLE`). Composite unique `[roomId, bedNumber]`.

---

## 3. Critical Rule: Database-Level Unique Active Bed Allocation

### The Challenge:
In a concurrent hostel environment, two staff members might simultaneously attempt to allocate the same free bed (`B-12`) to two different students. Relying only on application-level checks allows race conditions.

### The Architectural Solution:
The `Allocation` table implements a dedicated column `activeBedId`:
```prisma
model Allocation {
  id             String    @id @default(cuid())
  residentId     String
  resident       Resident  @relation(fields: [residentId], references: [id])
  bedId          String
  bed            Bed       @relation(fields: [bedId], references: [id])
  status         String    @default("ACTIVE") // ACTIVE, CLOSED
  allocationDate DateTime  @default(now())
  checkInDate    DateTime?
  checkOutDate   DateTime?
  allocatedBy    String
  notes          String?

  // Database-Level Unique Constraint:
  activeBedId    String?   @unique
}
```

1. **When an allocation is created with `status: ACTIVE`:**  
   `activeBedId` is populated with `bed.id`.  
   Because `activeBedId` carries a `@unique` constraint in SQLite, the database engine **rejects any concurrent second insert** attempting to use the same `activeBedId` with error code `P2002` (Unique constraint violation).
2. **When the resident checks out (`status: CLOSED`):**  
   `activeBedId` is updated to `null`.  
   Relational SQL engines permit multiple `null` entries in unique columns, freeing the bed to receive future allocations without conflict.

---

## 4. Derived & Computed Status Logic

To eliminate data redundancy and synchronization hazards, bed statuses are dynamically derived:
```typescript
export function computeBedStatus(bed) {
  if (bed.configuredStatus === 'UNAVAILABLE') return 'UNAVAILABLE';
  const activeAlloc = bed.allocations?.find(a => a.status === 'ACTIVE');
  if (activeAlloc) {
    return activeAlloc.checkInDate ? 'CHECKED_IN' : 'ALLOCATED';
  }
  return 'AVAILABLE';
}
```

* **GREEN (`AVAILABLE`):** Bed has no active allocation and is not set to unavailable.
* **AMBER (`ALLOCATED`):** Bed has an active allocation, but check-in date is pending.
* **BLUE (`CHECKED_IN`):** Bed has an active allocation with recorded check-in timestamp.
* **RED (`UNAVAILABLE`):** Bed explicitly marked offline for maintenance or repairs.

---

## 5. Audit Logging Architecture (`AuditLog`)
Every critical state change writes an append-only entry:
* `userId`: Actor foreign key.
* `username`: Actor identifier snapshot.
* `action`: Action code (`ALLOCATION`, `CHECK_IN`, `CHECK_OUT`, `RESIDENT_REGISTRATION`, `RESIDENT_UPDATE`, `FEE_PAYMENT`, `LEAVE_APPROVED`, etc.).
* `entityType`: Target table name (`Allocation`, `Resident`, `FeeRecord`, `LeaveRequest`).
* `entityId`: Primary key of affected record.
* `previousValue`: JSON serialized previous state snapshot.
* `newValue`: JSON serialized committed state snapshot.
* `ipAddress`: Client network IP address.
* `createdAt`: Immutable ISO 8601 server timestamp.
