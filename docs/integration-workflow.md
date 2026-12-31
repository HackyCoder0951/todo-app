# Integration workflow

## Local setup

1. Install the workspace dependencies from the repository root:

   ```sh
   npm install
   ```

2. Copy `apps/api/.env.example` to `apps/api/.env` and set a reachable PostgreSQL `DATABASE_URL` and a non-empty `JWT_SECRET`. Keep `.env` private. `PORT` defaults to `3000`; `WEB_ORIGIN` defaults to `http://localhost:5173`.

   For email notifications, set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_FROM`, and, when required by the server, `SMTP_USER` and `SMTP_PASSWORD`. Vercel Queue credentials are supplied by a linked Vercel project; no queue secret belongs in `.env`.

   For email notifications, set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_FROM`, and, when required by the server, `SMTP_USER` and `SMTP_PASSWORD`. Vercel Queue credentials are supplied by a linked Vercel project; no queue secret belongs in `.env`.

3. Generate the Prisma client and apply migrations from the repository root:

   ```sh
   npm run prisma:generate --workspace @taskflow/api
   npm run prisma:migrate --workspace @taskflow/api
   ```

4. Start the frontend and API in separate terminals:

   ```sh
   npm run dev
   npm run api:dev
   ```

The web app defaults to `http://localhost:5173`. The API defaults to `http://localhost:3000/api`. In Vite development, `/api` is proxied to `http://localhost:3000`; set `API_PROXY_TARGET` to use another local API host. `VITE_API_URL` can override the browser API base URL explicitly. In the Vercel deployment, leave `VITE_API_URL` unset so browser requests use the same-origin `/api` rewrite.

## Sign in and make an authenticated request

Register or log in to get an `accessToken`:

```sh
curl -X POST http://localhost:3000/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"name":"Ada Lovelace","email":"ada@example.com","password":"correct-horse-12"}'
```

The response has this shape:

```json
{
  "user": {
    "id": "<user-uuid>",
    "name": "Ada Lovelace",
    "email": "ada@example.com",
    "createdAt": "<ISO timestamp>"
  },
  "accessToken": "<JWT>"
}
```

Pass the token as a bearer token for protected routes:

```sh
curl http://localhost:3000/api/tasks \
  -H 'Authorization: Bearer <JWT>'
```

The frontend does this automatically in `apps/web/src/lib/api.js`. Feature services pass paths such as `/tasks`; they do not add `/api` themselves.

## Assign tasks to another user

Search registered users with `GET /api/users/search?q=ad` (at least two characters). Create a task and assign it in one request:

```json
{
  "title": "Review the project report",
  "description": "Check the figures and leave comments.",
  "priority": "HIGH",
  "dueDate": "2027-01-15T00:00:00.000Z",
  "assignedToId": "<recipient-user-uuid>",
  "requiresAcceptance": true
}
```

Omitting `requiresAcceptance` starts the assignment as `ACTIVE`; setting it to `true` starts it as `PENDING`. Recipients accept or reject at `PATCH /api/assignments/:id/respond`. The creator can cancel or reassign a pending or active assignment. Reassignment keeps the prior assignment row and creates a new row for the new recipient.

`GET /api/assignments/incoming` lists received assignment history; `GET /api/assignments/outgoing` lists assignments created by the current user. Active assignees can update task status from My Tasks but cannot edit the task's title, description, priority, or due date. Completing a task also marks its active assignment `COMPLETED`.

`GET /api/notifications` lists in-app notifications; `PATCH /api/notifications/:id/read` and `PATCH /api/notifications/read-all` mark them as read. Email messages are queued through Vercel Queues and sent by the private `taskflow-email` consumer using SMTP. The consumer retries failed sends and records terminal failures in the email delivery row.

## Create and update tasks

Create-task request fields are validated by `CreateTaskDto`:

```json
{
  "title": "Prepare project report",
  "description": "Collect the latest project metrics.",
  "status": "TODO",
  "priority": "MEDIUM",
  "dueDate": "2027-01-15T00:00:00.000Z"
}
```

`title` is required. `description`, `status`, `priority`, and `dueDate` are optional. Status and priority values must match the uppercase API enums. `PATCH /api/tasks/:id` accepts optional fields from `UpdateTaskDto`. Task IDs must be UUIDs.

## Preferences

`GET /api/users/me/preferences` returns the current user's `theme`, `compactTasks`, and `defaultPriority`. `PATCH` accepts all three fields:

```json
{
  "theme": "dark",
  "compactTasks": false,
  "defaultPriority": "MEDIUM"
}
```

The preferences UI uses lowercase priority values. `preferencesService.js` converts them to the uppercase API enum before sending the request.

## OpenAPI and checks

- Swagger UI: `http://localhost:3000/api/docs`
- OpenAPI JSON: `http://localhost:3000/api/openapi.json`
- OpenAPI YAML: `http://localhost:3000/api/openapi.yaml`
- Root lint: `npm run lint`
- API lint: `npm run lint --workspace @taskflow/api`
- Frontend build: `npm run build`
- API build: `npm run api:build`
- API e2e: `npm run test:e2e --workspace @taskflow/api -- --runInBand`

The current e2e suite mocks database-backed feature services. It verifies HTTP routing, validation, JWT protection, and OpenAPI generation; it does not verify PostgreSQL queries or migrations.
