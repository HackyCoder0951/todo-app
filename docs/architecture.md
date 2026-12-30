# TaskFlow architecture

TaskFlow is a workspace monorepo with a React/Vite frontend in `apps/web` and a NestJS API in `apps/api`. The API owns persistence through Prisma and PostgreSQL. The frontend keeps feature UI state and delegates HTTP requests to feature services.

## Frontend

```mermaid
flowchart TD
  Entry[main.jsx] --> Provider[AuthProvider]
  Provider --> App[app/App.jsx]
  App --> Auth[Auth feature]
  App --> Dash[Dashboard feature]
  Dash --> Tasks[Tasks feature]
  Dash --> Prefs[Preferences feature]
  Dash --> Profile[Profile feature]
  Dash --> Stats[Dashboard summary component]
  Auth --> AuthService[authService]
  Tasks --> TaskService[taskService]
  Prefs --> PrefService[preferencesService]
  Profile --> UserService[userService]
  Stats --> DashboardService[dashboardService]
  AuthService --> Client[lib/api.js]
  TaskService --> Client
  PrefService --> Client
  UserService --> Client
  DashboardService --> Client
```

- `main.jsx` mounts React and wraps the app in `AuthProvider`.
- `AuthProvider` owns the current user, loading state, login, registration, session restore, and logout.
- `AuthContext` exposes auth state and actions through `useAuth()`.
- `app/App.jsx` selects the auth screen or the authenticated dashboard.
- `features/*` own UI, hooks, API services, and feature validation where applicable.
- `lib/api.js` owns the API base URL, JSON fetch behavior, bearer token header, and API error conversion.
- `components/` contains UI shared across features. `styles/` contains page and feature stylesheets.

## Backend

```mermaid
flowchart TD
  Main[main.ts] --> Root[AppModule]
  Root --> Config[ConfigModule]
  Root --> Health[HealthController and HealthService]
  Root --> Auth[AuthModule]
  Root --> Users[UsersModule]
  Root --> Prefs[PreferencesModule]
  Root --> Tasks[TasksModule]
  Root --> Dashboard[DashboardModule]
  Root --> Prisma[Global PrismaModule]
  Auth --> Jwt[JwtModule and JwtStrategy]
  Users --> Guard[JwtAuthGuard]
  Prefs --> Guard
  Tasks --> Guard
  Dashboard --> Guard
  Auth --> Prisma
  Users --> Prisma
  Prefs --> Prisma
  Tasks --> Prisma
  Dashboard --> Prisma
  Health --> Prisma
  Prisma --> DB[(PostgreSQL)]
```

- `main.ts` configures `/api`, validation, CORS, OpenAPI, and the listening port.
- `AppModule` composes global configuration, Prisma, health, and feature modules.
- Each feature module binds its controller and service.
- `JwtAuthGuard` and `JwtStrategy` protect user-scoped feature routes and supply the authenticated user identity.
- `PrismaModule` is global, so feature services can inject `PrismaService` without importing the module individually.
- `PrismaService` creates a Prisma client using the PostgreSQL adapter and `DATABASE_URL`.

## Boundaries and contracts

The OpenAPI contract is generated from controller and DTO decorators and served at `/api/openapi.json`, `/api/openapi.yaml`, and `/api/docs`. Request DTOs contain class-validator rules as well as request schema descriptions. Response DTOs document the returned shapes.

The preferences feature has an independent module and service. Its route remains under `/users/me/preferences` to preserve the existing API URL. Task list ordering controls are currently local UI state; the backend does not persist task ordering.

## Current source notes

- `apps/api/src/app.controller.ts` is an unused health controller duplicate; `AppModule` registers `HealthController` instead.
- `apps/api/src/app.module.js` and `apps/api/src/main.js` are legacy JavaScript files beside the active TypeScript bootstrap and module. They are excluded from lint and are not used by the Nest TypeScript build.
- `features/profile/utils/profileValidation.js` exists but the current profile screen is read-only and does not call it.
