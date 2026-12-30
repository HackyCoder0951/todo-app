# API flow

TaskFlow uses a React frontend, a NestJS REST API, Prisma, and PostgreSQL. The browser talks to the API through one shared request helper. The API owns authentication, validation, authorization, and persistence.

## Browser to database

```mermaid
sequenceDiagram
  participant UI as React feature UI
  participant Service as Feature service
  participant Client as lib/api.js
  participant API as Nest controller
  participant Guard as JWT guard and strategy
  participant Logic as Feature service (Nest)
  participant Prisma as PrismaService
  participant DB as PostgreSQL

  UI->>Service: User action and feature data
  Service->>Client: apiRequest(path, options)
  Client->>API: HTTP request and optional Bearer token
  API->>Guard: Verify token for protected route
  Guard-->>API: req.user.userId and req.user.email
  API->>Logic: Call method with userId and validated DTO
  Logic->>Prisma: Prisma query scoped to userId
  Prisma->>DB: SQL query
  DB-->>Prisma: Rows or result
  Prisma-->>Logic: Model data
  Logic-->>API: Response data
  API-->>Client: JSON and HTTP status
  Client-->>Service: Parsed data or Error
  Service-->>UI: Feature-shaped data
```

## Authentication flow

1. `Login` or `Register` calls `useAuth()` from the shared auth context.
2. `AuthProvider` calls `authService`, which sends `POST /auth/login` or `POST /auth/register` through `lib/api.js`.
3. `AuthService` normalizes the email, verifies or hashes the password, and signs a JWT. Registration hashes the password with bcrypt; the stored hash is never returned.
4. `AuthProvider` stores the returned access token in `localStorage` under `taskflow-token` and exposes the returned user to the UI.
5. On reload, the provider reads that token and requests `GET /users/me`. If the request fails, it removes the token and clears the user.
6. Protected controllers use `JwtAuthGuard`. The JWT strategy validates the bearer token and exposes `userId` and `email` on the request.
7. Logout removes the token locally. There is no server-side token revocation endpoint.

## Task data mapping

Task API status and priority values use uppercase Prisma enums: `TODO`, `IN_PROGRESS`, `DONE`, `LOW`, `MEDIUM`, and `HIGH`. The task feature service maps priority to lowercase for the UI and maps task status to the UI's `completed` boolean. It converts date-only input into the API's ISO date value and maps an empty due date to `null`.

The API applies a global `ValidationPipe` with `whitelist`, `transform`, and `forbidNonWhitelisted` enabled. Request DTOs reject invalid field values and unexpected fields before controller logic runs.

## Current route surface

All routes below include the global `/api` prefix. `Bearer` means `Authorization: Bearer <accessToken>` is required.

| Method | Route                       | Auth   | Purpose                                     |
| ------ | --------------------------- | ------ | ------------------------------------------- |
| GET    | `/api/health`               | Public | API and database health                     |
| POST   | `/api/auth/register`        | Public | Create an account and return a token        |
| POST   | `/api/auth/login`           | Public | Authenticate and return a token             |
| GET    | `/api/users/me`             | Bearer | Read the signed-in user profile             |
| GET    | `/api/users/me/preferences` | Bearer | Read user preferences                       |
| PATCH  | `/api/users/me/preferences` | Bearer | Update user preferences                     |
| POST   | `/api/tasks`                | Bearer | Create a task                               |
| GET    | `/api/tasks`                | Bearer | List the signed-in user's tasks             |
| GET    | `/api/tasks/:id`            | Bearer | Read one task owned by the signed-in user   |
| PATCH  | `/api/tasks/:id`            | Bearer | Update one task owned by the signed-in user |
| DELETE | `/api/tasks/:id`            | Bearer | Delete one task owned by the signed-in user |
| GET    | `/api/dashboard/summary`    | Bearer | Count tasks by status                       |

Preferences have their own backend module, but retain `/users/me/preferences` to keep the existing API contract.
