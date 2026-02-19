# ER Relationship Explanation

This document outlines the core relationships and design decisions for the Digitech system database schema.

## Core Modules

### 1. Identity & Access (IAM)
- **Roles & Users**: A 1:N relationship between `roles` and `users`. Every user must be assigned a role.
- **Teams & Users**: 
    - A team can have one lead (`lead_id` in `teams`).
    - Many-to-Many relationship between `users` and `teams` via the `team_members` junction table, allowing users to participate in multiple teams.

### 2. Operations & Project Management
- **Clients & Projects**: 1:N relationship. A project belongs to a client.
- **Projects & Milestones**: 1:N relationship. Milestones are logical groupings of work within a project.
- **Milestones & Tasks**: 1:N relationship. Tasks are the granular units of work.
- **Projects & Tasks**: 1:N relationship (direct) for tasks that might not belong to a specific milestone.
- **SOWs (Statement of Work)**:
    - Linked to both `projects` and `clients`.
    - `sows` acts as a header; `sow_versions` stores the actual content and history.

### 3. HR & Attendance
- **Attendance**: Linked to `users`. Unique constraint on `(user_id, date)` ensures only one record per day.
- **Leaves**:
    - `leave_requests` links a `user` to a `leave_type`.
    - Support for approver workflow (`approved_by` -> `users`).
- **Shifts**: `shift_patterns` maps `users` to `shifts` over a period of time.

### 4. Finance & Payroll
- **Payroll**: 
    - Linked to a `user` and a `pay_period`.
    - Base salary, bonuses, and deductions are stored as decimals for precision.

## Design Patterns

### UUIDs
- All primary keys use CHAR(36) UUIDs for decentralized ID generation and easier future migrations.

### Relational Integrity
- **ON DELETE CASCADE**: Used for dependent entities (e.g., deleting a project deletes its tasks and milestones).
- **ON DELETE RESTRICT**: Used for critical master data (e.g., cannot delete a role if it has users).
- **ON DELETE SET NULL**: Used for optional references (e.g., removing a user who is a team lead).

### Soft Delete
- Most operational tables include a `deleted_at` timestamp.
- The system is designed to use Prisma Extensions to automatically filter out soft-deleted records.

### Metadata
- `created_at` and `updated_at` are automatically handled at the database level using defaults and `ON UPDATE CURRENT_TIMESTAMP`.
