# Feature and module reference

This page describes the active frontend and backend source by feature. API response DTOs are documentation schemas for response payloads; request DTOs also carry runtime `class-validator` rules.

## Frontend entry and app shell

| File                                          | Responsibility                                                                                        |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `apps/web/src/main.jsx`                       | Creates the React root, imports global CSS, and mounts `AuthProvider` around `App`.                   |
| `apps/web/src/app/App.jsx`                    | Shows the loading state, login/register screens, or authenticated `Dashboard`.                        |
| `apps/web/src/app/providers/AuthProvider.jsx` | Restores a saved session; implements login, registration, and logout; saves/removes `taskflow-token`. |
| `apps/web/src/context/AuthContext.jsx`        | Creates the auth context and exports `useAuth()`.                                                     |
| `apps/web/src/lib/api.js`                     | Adds the configured API base URL, JSON headers, optional bearer token, and shared error handling.     |
| `apps/web/src/components/FieldError.jsx`      | Displays a field-level validation message.                                                            |
| `apps/web/src/components/Sidebar.jsx`         | Dashboard navigation for dashboard, task filters, profile, and preferences.                           |

## Authentication

### Frontend: `features/auth`

| File                      | Responsibility                                                                   |
| ------------------------- | -------------------------------------------------------------------------------- |
| `components/Login.jsx`    | Collects login credentials, calls `useAuth().login()`, and shows request errors. |
| `components/Register.jsx` | Collects account fields, calls `useAuth().register()`, and shows request errors. |
| `services/authService.js` | Calls `POST /auth/register`, `POST /auth/login`, and `GET /users/me`.            |

### Backend: `src/auth`

| File                       | Responsibility                                                                                                             |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `auth.module.ts`           | Registers Passport, async JWT config, controller, service, and strategy. Reads `JWT_SECRET` and optional `JWT_EXPIRES_IN`. |
| `auth.controller.ts`       | Defines public `POST /auth/register` and `POST /auth/login`.                                                               |
| `auth.service.ts`          | Normalizes emails, checks duplicates, hashes passwords with bcrypt, checks login credentials, and signs JWTs.              |
| `jwt.strategy.ts`          | Reads bearer JWTs, verifies them, and maps `sub` and `email` into `req.user`.                                              |
| `dto/register.dto.ts`      | Validates name, email, and password on registration.                                                                       |
| `dto/login.dto.ts`         | Validates email and password on login.                                                                                     |
| `dto/auth-response.dto.ts` | Documents the auth response `{ user, accessToken }` and user fields.                                                       |

## Tasks

### Frontend: `features/tasks`

| File                      | Responsibility                                                                          |
| ------------------------- | --------------------------------------------------------------------------------------- |
| `components/TodoForm.jsx` | Collects and validates task fields before calling `addTask`.                            |
| `components/TodoList.jsx` | Renders the visible task collection.                                                    |
| `components/TodoItem.jsx` | Renders a task and handles edit, delete, completion toggle, and ordering actions.       |
| `hooks/useTasks.js`       | Loads tasks and owns task list, loading, error, and CRUD state. Ordering is local-only. |
| `services/taskService.js` | Calls task endpoints and maps API enum/date/status values to the UI model and back.     |
| `utils/taskValidation.js` | Validates title, due date, and description for the task form.                           |

### Backend: `src/tasks`

| File                       | Responsibility                                                                                           |
| -------------------------- | -------------------------------------------------------------------------------------------------------- |
| `tasks.module.ts`          | Registers `TasksController` and `TasksService`.                                                          |
| `tasks.controller.ts`      | Defines create, list, read, update, and delete routes; applies `JwtAuthGuard`; parses task IDs as UUIDs. |
| `tasks.service.ts`         | Reads/writes task rows and scopes reads, updates, and deletes by authenticated `userId`.                 |
| `dto/create-task.dto.ts`   | Validates task creation fields. `title` is required; the other fields are optional.                      |
| `dto/update-task.dto.ts`   | Validates optional task update fields.                                                                   |
| `dto/task-response.dto.ts` | Documents task response fields and the delete result.                                                    |

## Dashboard summary

### Frontend: `features/dashboard`

| File                            | Responsibility                                                                                                  |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `Dashboard.jsx`                 | Authenticated layout, sidebar selection, task loading, and choosing profile/preferences/task/dashboard content. |
| `components/DashboardStats.jsx` | Loads dashboard counts and renders total, completed, pending, and completion rate.                              |
| `services/dashboardService.js`  | Calls `GET /dashboard/summary`.                                                                                 |

### Backend: `src/dashboard`

| File                                    | Responsibility                                              |
| --------------------------------------- | ----------------------------------------------------------- |
| `dashboard.module.ts`                   | Registers the dashboard controller and service.             |
| `dashboard.controller.ts`               | Defines protected `GET /dashboard/summary`.                 |
| `dashboard.service.ts`                  | Counts the current user's tasks by status.                  |
| `dto/dashboard-summary-response.dto.ts` | Documents `total`, `todo`, `inProgress`, and `done` counts. |

## Profile

| File                                                       | Responsibility                                                                         |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `apps/web/src/features/profile/Profile.jsx`                | Loads and displays the signed-in user's profile.                                       |
| `apps/web/src/features/profile/services/userService.js`    | Calls `GET /users/me`.                                                                 |
| `apps/web/src/features/profile/utils/profileValidation.js` | Defines profile form checks but is not currently used by the read-only profile screen. |
| `apps/api/src/users/users.module.ts`                       | Registers the users controller and service.                                            |
| `apps/api/src/users/users.controller.ts`                   | Defines protected `GET /users/me`.                                                     |
| `apps/api/src/users/users.service.ts`                      | Selects public profile fields for the authenticated user.                              |
| `apps/api/src/users/dto/user-profile-response.dto.ts`      | Documents the profile response fields.                                                 |

## Preferences

### Frontend: `features/preferences`

| File                             | Responsibility                                                                                     |
| -------------------------------- | -------------------------------------------------------------------------------------------------- |
| `Preferences.jsx`                | Renders theme, compact-task, and default-priority controls.                                        |
| `hooks/usePreferences.js`        | Loads preference data, maps API priority to lowercase UI state, saves changes, and exposes errors. |
| `services/preferencesService.js` | Calls `GET` and `PATCH /users/me/preferences`; maps priority to the uppercase API enum.            |

### Backend: `src/preferences`

| File                              | Responsibility                                                             |
| --------------------------------- | -------------------------------------------------------------------------- |
| `preferences.module.ts`           | Registers the preferences controller and service independently from users. |
| `preferences.controller.ts`       | Defines protected `GET` and `PATCH /users/me/preferences`.                 |
| `preferences.service.ts`          | Reads and updates preference fields on the authenticated user's row.       |
| `dto/update-preference.dto.ts`    | Validates theme, compact-task boolean, and default priority.               |
| `dto/preferences-response.dto.ts` | Documents the preferences response fields.                                 |

## Health, shared API infrastructure, and persistence

| File                                                 | Responsibility                                                                                              |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `apps/api/src/app.module.ts`                         | Root module. Imports global config, Prisma, and feature modules; registers health controller/service.       |
| `apps/api/src/main.ts`                               | Sets `/api`, validation, CORS, OpenAPI, and server port.                                                    |
| `apps/api/src/openapi.ts`                            | Builds and serves Swagger UI, JSON, and YAML documents.                                                     |
| `apps/api/src/health/health.controller.ts`           | Defines public `GET /health` (full URL `/api/health`).                                                      |
| `apps/api/src/health/health.service.ts`              | Reports app metadata and PostgreSQL connectivity.                                                           |
| `apps/api/src/health/health-response.dto.ts`         | Documents health response fields.                                                                           |
| `apps/api/src/prisma/prisma.module.ts`               | Exposes `PrismaService` globally.                                                                           |
| `apps/api/src/prisma/prisma.service.ts`              | Configures Prisma with `DATABASE_URL`, connects/disconnects with app lifecycle, and checks DB connectivity. |
| `apps/api/src/common/guards/jwt-auth.guard.ts`       | Runs the Passport JWT strategy for protected routes.                                                        |
| `apps/api/src/common/types/authenticated-request.ts` | Types the authenticated request's `userId` and email fields.                                                |
