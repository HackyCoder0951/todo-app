# User-to-user task assignment

TaskFlow assignments keep the existing task creator in `Task.userId`. Each assignment is its own `TaskAssignment` row, so a reassignment cancels the previous row and adds a new row without overwriting history.

## Lifecycle

```mermaid
stateDiagram-v2
  [*] --> PENDING: requiresAcceptance true
  [*] --> ACTIVE: requiresAcceptance false
  PENDING --> ACTIVE: recipient accepts
  PENDING --> REJECTED: recipient rejects
  PENDING --> CANCELLED: creator cancels or reassigns
  ACTIVE --> CANCELLED: creator cancels or reassigns
  ACTIVE --> COMPLETED: task status becomes DONE
```

Task progress remains the existing `TODO`, `IN_PROGRESS`, or `DONE` status. The assignment status records the handoff and response. A PostgreSQL partial unique index permits at most one `PENDING` or `ACTIVE` assignment for a task, including concurrent reassignment attempts.

## API routes

All routes require a JWT bearer token.

| Route | Purpose and authorization |
| --- | --- |
| `GET /api/users/search?q=` | Search registered users by name or email; excludes the signed-in user. |
| `POST /api/assignments` | Create a task owned by the caller and assign it to one registered user. |
| `GET /api/assignments/incoming` | List assignment history addressed to the caller. |
| `GET /api/assignments/outgoing` | List assignment history created by the caller. |
| `GET /api/assignments/:id` | Read an assignment only as its sender or recipient. |
| `PATCH /api/assignments/:id/respond` | Recipient accepts or rejects a pending assignment that requires acceptance. |
| `PATCH /api/assignments/:id/reassign` | Task creator cancels the current open assignment or replaces a rejected/cancelled one, then creates a new history row for another recipient. |
| `PATCH /api/assignments/:id/cancel` | Task creator cancels a pending or active assignment. |
| `GET /api/notifications` | List the caller's latest in-app notifications. |
| `PATCH /api/notifications/:id/read` | Mark one of the caller's notifications as read. |
| `PATCH /api/notifications/read-all` | Mark all of the caller's notifications as read. |

Creating an assignment creates its task and assignment in one database transaction. Respond, cancel, and reassign also use transactions. Reassigning a rejected or cancelled assignment keeps that terminal history row unchanged. The creator is always the task owner; an active assignee can read the task and update only its progress. Other task details remain creator-controlled.

## Notification and email flow

Each assignment event writes an in-app `Notification` and an `EmailDelivery` outbox row in the same transaction as its state change. The API then publishes the delivery ID to Vercel Queue topic `taskflow-email`. The private queue consumer reads the outbox row, sends through the configured SMTP server, and records `SENT` or a retry/failure state. Queue delivery is at least once, so the consumer uses a database claim and sent-state check to avoid duplicate sends in the common retry case.

Events currently notify the recipient on assignment, the creator on accept/reject, the recipient on cancel or reassignment, and the other party when an active task is completed. Email addresses are snapshotted into the outbox row when the notification is created.

```mermaid
sequenceDiagram
  autonumber
  actor User
  participant Web as AssignmentForm
  participant API as AssignmentsController
  participant Logic as AssignmentsService
  participant DB as PostgreSQL
  participant Queue as Vercel Queue
  participant Worker as Private email consumer
  participant SMTP as SMTP server

  User->>Web: Submit task, recipient, and acceptance choice
  Web->>API: POST /api/assignments with JWT
  API->>Logic: create(userId, dto)
  Logic->>DB: Transaction creates Task, TaskAssignment, Notification, EmailDelivery
  DB-->>Logic: Commit new assignment and outbox row
  Logic->>Queue: Publish emailDeliveryId with idempotency key
  Logic-->>Web: 201 assignment response
  Queue->>Worker: Deliver taskflow-email message
  Worker->>DB: Claim queued email delivery
  Worker->>SMTP: Send message using SMTP settings
  SMTP-->>Worker: Accepted or error
  Worker->>DB: Mark SENT, retryable QUEUED, or terminal FAILED
```

Vercel Queues are a beta service. The current Vercel CLI detects this API service's queue trigger but reports that service-hosted queue triggers cannot be registered locally yet. Test the consumer in a Vercel deployment with the project's Queue and SMTP settings. The API e2e suite mocks persistence and does not connect to SMTP or Vercel Queues.

## Database changes

The additive migrations are:

- `20261230120000_add_task_assignments`: assignment enum/table, foreign keys, indexes, and the partial unique index for open assignments.
- `20261230130000_notifications_email_delivery`: in-app notifications and the SMTP outbox table.

Apply them with `npm run prisma:migrate --workspace @taskflow/api`, then run `npm run prisma:generate --workspace @taskflow/api` if your local Prisma command does not generate the client automatically.
