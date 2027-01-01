# CineMeow Feature Index & Roadmap

This page is the central index for tracking feature specifications, implementation status, architectural scope, and service dependencies across the CineMeow platform.

> [!TIP]
> Before implementing a new feature, register it here with a unique feature ID, identify the affected modules or services, and link its specification page.

---

## 1. Status Legend

| Status         | Definition                                                                              |
| -------------- | --------------------------------------------------------------------------------------- |
| 🟢 Live        | Fully implemented, tested, and running in the target environment.                       |
| 🟡 In Progress | Currently being implemented, tested, or reviewed.                                       |
| 🔵 Planned     | Requirements and acceptance criteria are defined and ready for implementation planning. |
| 🟣 In Design   | Requirements, architecture, data modeling, or API contracts are still being discussed.  |

---

## 2. Feature Catalog

### 2.1 Backend and Architecture

| Feature ID | Feature Title                                                 | Target Modules / Services                                     | Status         | Specification                                              |
| ---------- | ------------------------------------------------------------- | ------------------------------------------------------------- | -------------- | ---------------------------------------------------------- |
| CM-000001  | Refactor Backend Services into a Parent Module                | `core`, `profile`, `movie`, `cinema`, `showtime`, `promotion` | 🟢 Live        | [Feature Specification](Feature-Refactor-Backend-Services) |
| CM-000004  | Single-Seat Gap Prevention Rule Engine                        | `showtime`, `booking`, `client-frontend`                      | 🟢 Live        | [Feature Specification](Feature-Single-Seat-Gap-Rule)      |
| CM-000005  | Remove ShowtimeSeat & Unify Dynamic Seat Inventory in Booking Service | `showtime`, `booking`, `cinema`, `client-frontend`            | 🟢 Live        | [Feature Specification](Feature-Remove-Showtime-Seat)      |
| CM-000006  | End-to-End Cinema Ticket Booking Workflow Specification       | `booking`, `payment`, `cinema`, `notification`, `client`      | 🟣 In Design   | [Feature Specification](Feature-Ticket-Booking-Workflow)   |
| CM-000007  | Prevent Showtime Overlap with PostgreSQL Exclusion Constraint | `core/showtime`, `core-app`, `admin-frontend`                 | 🟢 Live        | [Feature Specification](Feature-Postgres-Exclusion-Constraint-Showtime) |
| CM-000008  | Sweetbox Couple Seat Atomic Constraint Rule                   | `core/cinema`, `booking`, `client-frontend`, `admin-frontend` | 🟢 Live        | [Feature Specification](Feature-Sweetbox-Atomic-Seat-Constraint) |
| CM-000010  | Concurrency Control: Pessimistic/Optimistic Locking & Race Tests | `booking-service`, `core/promotion`                          | 🔵 Planned     | [Concurrency Track](../roadmap/ROADMAP_CONCURRENCY_MASTERY) |
| CM-000011  | Distributed Concurrency: Redis Redisson Lock for Seat Hold   | `booking-service`, `core/showtime`, `Redis`                   | 🔵 Planned     | [Concurrency Track](../roadmap/ROADMAP_CONCURRENCY_MASTERY) |
| CM-000012  | Kafka Infra, Booking Event Migration & Remove RabbitMQ        | `booking-service`, `notification-service`, `Kafka`            | 🟡 In Progress | [Feature Specification](Feature-Kafka-Infrastructure-And-Booking-Migration) |
| CM-000013  | Kafka Resilience: Retry Topics, DLT & Idempotent Consumer     | `booking-service`, `notification-service`, `Redis`            | 🔵 Planned     | [Feature Specification](Feature-Kafka-Retry-DLT-And-Idempotency) |
| CM-000014  | Event-Driven Payment Choreography & Transactional Outbox      | `payment-service`, `booking-service`, `Kafka`                 | 🔵 Planned     | [Feature Specification](Feature-Kafka-Outbox-And-Payment-Events) |
| CM-000015  | Kafka Multi-Consumer Fan-Out, Expiration & Event Replay       | `booking-service`, `notification-service`, `Kafka`            | 🔵 Planned     | [Feature Specification](Feature-Kafka-Fanout-And-Booking-Lifecycle) |
| CM-000016  | Full-Stack Docker Containerization & Orchestration Mastery    | `all-backend`, `all-frontend`, `Docker`, `Nginx`              | 🔵 Planned     | [Feature Specification](Feature-Docker-Containerization-Mastery) |
| CM-000017  | Pluggable Notification Strategy Pattern & Email Failover      | `notification-service`                                        | 🟡 In Progress | [Feature Specification](Feature-Pluggable-Notification-Strategy-Failover) |
| CM-000018  | Movie Review & Moderation Core Module (`core/review-service`) | `core/review`, `core-app`, `api-gateway`, `booking`, `frontend` | 🟡 In Progress | [Feature Specification](Feature-Review-Management-Module) |
| CM-000019  | Editorial Content & Cinema Blog Module (`core/content-service`) | `core/content`, `core-app`, `api-gateway`, `movie`, `frontend` | 🔵 Planned     | [Feature Specification](Feature-Content-Article-Management-Module) |
| CM-000020  | Autonomous Transaction Service (Financial Ledger & Audit)     | `transaction-service`, `payment`, `booking`, `api-gateway`, `frontend` | 🔵 Planned     | [Feature Specification](Feature-Autonomous-Transaction-Service) |
| CM-000021  | Autonomous Analytics Service (Event-Driven BI & Dashboard)    | `analytics-service`, `booking`, `payment`, `transaction`, `showtime`, `frontend` | 🟡 In Progress | [Feature Specification](Feature-Autonomous-Analytics-Service) |
| CM-000022  | Dynamic App Settings & Event-Driven Hot Reload (`core/setting`) | `core/setting`, `core-app`, `api-gateway`, `booking`, `payment`, `notification`, `frontend` | 🔵 Planned     | [Feature Specification](Feature-Dynamic-App-Settings-Hot-Reload) |
| CM-000023  | Email Template System Refactoring & Shared Layout Fragments   | `notification-service`, `booking-service`, `auth-service`     | 🟢 Live        | [Feature Specification](Feature-Email-Template-System-Refactoring) |
| CM-000024  | Admin Monitor Hub & Live Kafka Control Room                   | `admin-frontend`, `notification-service`, `booking-service`, `api-gateway` | 🟡 In Progress | [Feature Specification](Feature-Kafka-Control-Room-Monitor) |
| CM-000026  | Pluggable Payment Gateway Strategy & Dynamic Config           | `payment-service`, `core/setting-service`, `admin-frontend`, `client-frontend` | 🔵 Planned     | [Feature Specification](Feature-Payment-Gateway-Strategy-And-Config) |
| CM-000027  | Observability Stack: Actuator, Prometheus & Grafana           | `all-backend`, `monitoring`                                   | 🔵 Planned     | [Feature Specification](Feature-Observability-Prometheus-Grafana) |
| CM-000028  | Webapp Visit Monitoring & In-Memory Concurrency Lab (Level 1) | `analytics-service`, `api-gateway`                            | 🔵 Planned     | [Feature Specification](Feature-Webapp-Visit-Monitoring-Concurrency) |
| CM-000029  | Unified Standard HTTP Status & Error Handling Refactoring     | `all-backend`, `api-gateway`, `frontend`                      | 🟢 Live        | [Feature Specification](Feature-Unified-Status-And-Error-Code-Standard) |

### 2.2 Frontend

| Feature ID | Feature Title                                                      | Target Modules / Services  | Status  | Specification                                             |
| ---------- | ------------------------------------------------------------------ | -------------------------- | ------- | --------------------------------------------------------- |
| CM-000002  | Comprehensive Admin Portal UI/UX Refactoring & Design System       | `frontend/admin-frontend`  | 🟢 Live     | [Feature Specification](Feature-Admin-UI-UX-Refactoring)  |
| CM-000003  | Comprehensive Client Portal UI/UX Refactoring & Dark Cinema Design | `frontend/client-frontend` | 🟢 Live     | [Feature Specification](Feature-Client-UI-UX-Refactoring) |
| CM-000009  | Explicit Multi-Step Booking Flow Refactoring (Seats, F&B, Payment) | `frontend/client-frontend` | 🟢 Live     | [Feature Specification](Feature-Client-Multi-Step-Booking-Flow) |
| CM-000025  | Admin Portal Anti-Slop UI Refactoring (`design-taste-frontend --app`) | `frontend/admin-frontend`  | 🟢 Live        | [Feature Specification](Feature-Admin-Portal-Unslop-Design-System) |

---

## 3. How to Register a New Feature

Follow these steps whenever a new feature is proposed.

1. **Assign a unique identifier.** Use the project's agreed naming convention and choose the next available ID. Do not reuse an existing ID.
2. **Define ownership.** Identify the affected backend modules, frontend applications, and external services.
3. **Create the specification page.** Use the naming convention `Feature-<Feature-Name>-<Feature-ID>`.
4. **Define the initial status.** Use `🟣 In Design` while requirements and technical decisions are being discussed.
5. **Document acceptance criteria.** Specify the expected behavior and conditions for completion.
6. **Add the feature to this index.** Include its ID, title, target modules or services, status, and specification link.
7. **Update the status as work progresses.** Change it to `🔵 Planned`, `🟡 In Progress`, and finally `🟢 Live` as appropriate.

### Feature ID Convention

Use one consistent ID convention for newly registered features.

Recommended format:

`CM-000001`, `CM-000002`, `CM-000003`, and so on.

Existing IDs such as `FEAT-003` and `FEAT-004` should remain unchanged unless the team explicitly decides to migrate the identifier convention.

---

## 4. Feature Specification Template

Create a separate Wiki page for each feature. Use the following template as the starting point.

### Feature Metadata

- **Feature ID:** `CM-XXXXXX`
- **Status:** 🟣 In Design
- **Target Modules / Services:** List affected modules and services.
- **Primary Owner:** Team or responsible developer.
- **Related Issues / Pull Requests:** Add links when available.

### 4.1 Overview and Business Value

Describe what the feature does, which problem it solves, and why it is needed.

### 4.2 Business Rules and Acceptance Criteria

- Rule 1: Describe the expected behavior.
- Rule 2: Describe validation and business constraints.
- Acceptance criteria: Define the conditions that must be satisfied before the feature is considered complete.

### 4.3 Architecture and Affected Components

- **APIs Exposed:** Document affected endpoints, HTTP methods, request formats, and response formats.
- **Events Published / Consumed:** Document relevant events, if applicable.
- **Database Changes:** Describe schema changes and migration scripts, if applicable.
- **Affected Modules:** List the modules that require changes.
- **Dependencies:** Identify dependencies on other features or external systems.

### 4.4 Sequence Diagram (Optional)

Add a Mermaid sequence diagram when the feature involves multiple components or services.

Example:

```mermaid
sequenceDiagram
    participant User
    participant Gateway
    participant Service
    User->>Gateway: Request
    Gateway->>Service: Forward request
    Service-->>Gateway: Response
    Gateway-->>User: Return response
```
